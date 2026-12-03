#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Fayed Plus market-price collector (v2, catalog + unit prices).

Reads CURRENT product prices from the two Egyptian stores whose robots.txt
allows automated reading of public pages:
  - Jumia Egypt  : robots.txt explicitly allows identified bots (<200 requests/min)
  - Spinneys Egypt: robots.txt allows public search/category HTML
                    (account / cart / api / graphql are disallowed and are never touched)

For every product group in scripts/catalog.py it collects the top matching
offers from each store, parses the pack size out of the product name, and
computes a unit price (EGP per kg / per litre / per piece) so prices of
different pack sizes can be compared honestly.

Writes rows to Supabase `market_prices` (upsert on query_key+store+name).
Runs locally or on a schedule in GitHub Actions. No secret is needed: the
publishable key plus the table's anon RLS policies are enough.
"""
import argparse
import html as ihtml
import json
import os
import re
import sys
import time
import unicodedata
import urllib.error
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor

from catalog import CATALOG

SUPABASE_URL = 'https://kvzkmigfjpkyeyfaocpv.supabase.co'
SUPABASE_KEY = 'sb_publishable_jXZbbn-mdxF96uDI6R_bmw_yGwyah6S'

CONTACT = 'contact: momosaber1992@gmail.com'
UA_JUMIA = f'FayedPlusPriceBot/1.0 (+https://chatreem-app-eg.github.io/fayed-plus/; {CONTACT})'
UA_HTML = ('Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) '
           f'Chrome/126.0 Safari/537.36 FayedPlusPriceBot/1.0 (+https://chatreem-app-eg.github.io/fayed-plus/; {CONTACT})')

GROCERY_CATS = {'pantry', 'dairy', 'drinks', 'bakery-sweets', 'cleaning',
                'personal', 'baby', 'produce', 'meat-fish', 'frozen', 'pets'}
MAX_PER_STORE = 5          # offers kept per group per store
SLEEP_BETWEEN_STORES = 0.6  # polite pacing

# ---------------------------------------------------------------- size parsing

_UNIT_ALTS = [
    ('kg', ['kg', 'kgs', 'kilogram', 'kilograms', 'كجم', 'كيلو']),
    ('kg', ['k']),
    ('g', ['g', 'gm', 'gms', 'gr', 'gram', 'grams', 'جم', 'جرام']),
    ('ml', ['ml', 'mls', 'milliliter', 'millilitre', 'مل']),
    ('L', ['l', 'ltr', 'litre', 'liter', 'litres', 'liters', 'لتر']),
    ('pcs', ['pcs', 'pc', 'pieces', 'piece', 'قطعة', 'قطع', 'حبة']),
    ('pcs', ['caps', 'capsules', 'كبسولة']),
    ('pcs', ['tabs', 'tablets', 'أقراص']),
    ('pcs', ['sachets', 'sachet', 'envelopes']),
    ('pcs', ['bags', 'bag', 'أكياس']),
    ('pcs', ['rolls', 'roll', 'لفة']),
    ('pcs', ['sheets', 'sheet']),
]
UNIT_MAP = {}
for canon, alts in _UNIT_ALTS:
    for a in alts:
        UNIT_MAP[a] = canon
_UNIT_PAT = '|'.join(sorted({re.escape(a) for _, alts in _UNIT_ALTS for a in alts},
                            key=len, reverse=True))

_NUM = r'(\d+(?:[.,]\d+)?)'
_P_AFTER = re.compile(rf'{_NUM}\s*({_UNIT_PAT})\b', re.I)
_P_MULTI = re.compile(rf'{_NUM}\s*[x×*]\s*{_NUM}\s*({_UNIT_PAT})\b', re.I)
_P_MULTI_AFTER = re.compile(rf'{_NUM}\s*({_UNIT_PAT})\s*[x×*]\s*{_NUM}\b', re.I)
_P_RANGE = re.compile(rf'{_NUM}\s*[-–]\s*{_NUM}\s*({_UNIT_PAT})\b', re.I)


def _num(s):
    return float(s.replace(',', '.'))


def _finish(value, unit, text):
    if not unit or value <= 0:
        return None
    if unit == 'kg':
        base, base_unit = value, 'kg'
    elif unit == 'g':
        base, base_unit = value / 1000.0, 'kg'
    elif unit == 'L':
        base, base_unit = value, 'L'
    elif unit == 'ml':
        base, base_unit = value / 1000.0, 'L'
    else:
        base, base_unit = value, 'pc'
    return {
        'size_text': re.sub(r'\s+', ' ', text).strip(),
        'size_value': round(value, 3),
        'size_unit': unit,
        'base_qty': round(base, 4),
        'base_unit': base_unit,
    }


def parse_size(name):
    """Pull the pack size out of a product name. Returns dict or None."""
    s = unicodedata.normalize('NFKC', name or '')

    m = _P_MULTI.search(s) or _P_MULTI_AFTER.search(s)
    if m:
        g = m.groups()
        if _P_MULTI.search(s):
            value = _num(g[0]) * _num(g[1])
        else:
            value = _num(g[0]) * _num(g[2])
        return _finish(value, UNIT_MAP.get(g[-1].lower()), m.group(0))

    m = _P_RANGE.search(s)
    if m:
        value = (_num(m.group(1)) + _num(m.group(2))) / 2
        return _finish(value, UNIT_MAP.get(m.group(3).lower()), m.group(0))

    # prefer the last explicit size in the name ("Rice 5kg + 500g free")
    found = list(_P_AFTER.finditer(s))
    if found:
        m = found[-1] if len(found) == 1 else found[0]
        unit = UNIT_MAP.get(m.group(2).lower())
        if unit == 'pcs' and len(found) > 1:
            m = found[0]
            unit = UNIT_MAP.get(m.group(2).lower())
        return _finish(_num(m.group(1)), unit, m.group(0))
    return None


def unit_price(price, size):
    if not size or not price:
        return None, None
    up = price / size['base_qty']
    return round(up, 3), size['base_unit']


# ---------------------------------------------------------------- fetching

def get(url, ua, tries=2, timeout=25):
    for attempt in range(tries):
        try:
            req = urllib.request.Request(url, headers={
                'User-Agent': ua,
                'Accept-Language': 'en-US,en;q=0.9',
                'Accept': 'text/html,application/xhtml+xml',
            })
            with urllib.request.urlopen(req, timeout=timeout) as r:
                return r.read().decode('utf-8', 'ignore')
        except Exception as e:  # noqa: BLE001
            print('fetch fail', url, e, file=sys.stderr)
            time.sleep(2 + attempt * 2)
    return ''


def price_value(text):
    if not text:
        return None
    m = re.search(r'([\d]+(?:[.,]\d+)?)', text.replace(',', ''))
    return float(m.group(1)) if m else None


_TOKEN_STOP = {'the', 'and', 'with', 'for', 'of', 'in', 'kg', 'g', 'ml', 'l', 'pcs', 'pc'}


def tokens(query):
    return [t for t in re.findall(r'[a-z0-9]+', query.lower()) if len(t) >= 3 and t not in _TOKEN_STOP]


DENY = ('sweetener', 'tablets', 'capsules', 'supplement', 'vitamins', 'collagen',
        'creatine', 'protein powder', 'slim', 'diet sugar', 'sugar free gum')


def score_name(name, query, toks, has_size):
    """Rough relevance score so the top offers are the product, not a lookalike."""
    low = (name or '').lower()
    score = 0
    phrase = query.lower()
    if phrase in low:
        score += 4
    elif toks and all(t in low for t in toks):
        score += 2
    elif toks and any(t in low for t in toks):
        score -= 2
    head = ' '.join(re.findall(r'[a-z0-9]+', low)[:3])
    if any(t in head for t in toks):
        score += 3
    if has_size:
        score += 1
    if len(name) <= 70:
        score += 1
    if any(d in low for d in DENY):
        score -= 12
    return score


def matches(name, toks):
    low = (name or '').lower()
    if not toks:
        return True
    return any(t in low for t in toks)


def jumia(query, toks, grocery=True):
    url = 'https://www.jumia.com.eg/catalog/?q=' + urllib.parse.quote(query)
    h = get(url, UA_JUMIA)
    rows = []
    for art in re.findall(r'<article class="prd[^"]*".*?</article>', h, re.S):
        name = re.search(r'data-gtm-name="([^"]*)"', art)
        price = re.search(r'<div class="prc[^"]*"[^>]*>([^<]+)</div>', art)
        old = re.search(r'<div class="old[^"]*"[^>]*>([^<]+)</div>', art)
        link = re.search(r'href="(/[^"]+\.html)"', art)
        img = re.search(r'data-src="([^"]+)"', art)
        cat = re.search(r'data-gtm-category="([^"]*)"', art)
        brand = re.search(r'data-gtm-brand="([^"]*)"', art)
        if not (name and price and link):
            continue
        cat_txt = ihtml.unescape(cat.group(1)) if cat else ''
        if grocery and cat_txt and not re.search(r'grocery|fresh|supermarket', cat_txt, re.I):
            continue
        nm = ihtml.unescape(name.group(1)).strip()
        p = price_value(price.group(1))
        if not p:
            continue
        row = dict(
            store='Jumia Egypt', name=nm, price=p,
            old_price=price_value(old.group(1)) if old else None,
            url='https://www.jumia.com.eg' + link.group(1),
            image=img.group(1) if img else None,
            brand=(ihtml.unescape(brand.group(1)).strip() if brand else None),
            category_path=cat_txt or None,
        )
        if matches(nm, toks):
            rows.append(row)
    rows.sort(key=lambda r: (-score_name(r['name'], query, toks, parse_size(r['name']) is not None), r['price']))
    out, seen = [], set()
    for r in rows:
        if r['url'] in seen:
            continue
        seen.add(r['url'])
        out.append(r)
        if len(out) >= MAX_PER_STORE:
            break
    return out


def spinneys(query, toks, grocery=True):
    url = 'https://spinneys-egypt.com/en/search?q=' + urllib.parse.quote(query)
    h = get(url, UA_HTML)
    rows = []
    for art in re.findall(r'<article[^>]*ProductCard.*?</article>', h, re.S):
        name = re.search(r'text-black font-medium">([^<]+)</p>', art)
        price = re.search(r'<bdi dir="ltr">([\d,.]+)</bdi>', art)
        link = re.search(r'href="(/en/product/[^"]+)"', art)
        img = re.search(r'(https://mcprod\.spinneys-egypt\.com/media/catalog/product/[^"\s]+)', art)
        if not (name and price and link):
            continue
        nm = ihtml.unescape(name.group(1)).strip()
        p = price_value(price.group(1))
        if not p:
            continue
        brand = nm.split(' - ')[0].strip() if ' - ' in nm else None
        row = dict(
            store='Spinneys Egypt', name=nm, price=p, old_price=None,
            url='https://spinneys-egypt.com' + link.group(1),
            image=img.group(1) if img else None,
            brand=brand, category_path=None,
        )
        if matches(nm, toks):
            rows.append(row)
    rows.sort(key=lambda r: (-score_name(r['name'], query, toks, parse_size(r['name']) is not None), r['price']))
    out, seen = [], set()
    for r in rows:
        if r['url'] in seen:
            continue
        seen.add(r['url'])
        out.append(r)
        if len(out) >= MAX_PER_STORE:
            break
    return out


# ---------------------------------------------------------------- supabase

def sb_request(path, data=None, method='GET', prefer=None):
    headers = {
        'apikey': SUPABASE_KEY,
        'Authorization': 'Bearer ' + SUPABASE_KEY,
        'Content-Type': 'application/json',
    }
    if prefer:
        headers['Prefer'] = prefer
    body = json.dumps(data, ensure_ascii=False).encode() if data is not None else None
    req = urllib.request.Request(SUPABASE_URL + path, data=body, method=method, headers=headers)
    with urllib.request.urlopen(req, timeout=60) as r:
        raw = r.read().decode('utf-8', 'ignore')
        return r.status, (json.loads(raw) if raw.strip() else None)


def _upsert_chunk(chunk):
    try:
        status, _ = sb_request(
            '/rest/v1/market_prices?on_conflict=query_key,store,name',
            data=chunk, method='POST',
            prefer='resolution=merge-duplicates,return=minimal')
        print('upsert', status, len(chunk), 'rows', flush=True)
        return len(chunk)
    except urllib.error.HTTPError as e:
        body = e.read().decode('utf-8', 'ignore')[:300]
        if len(chunk) > 1:
            mid = len(chunk) // 2
            print('chunk failed (%s), splitting %d' % (e.code, len(chunk)), flush=True)
            return _upsert_chunk(chunk[:mid]) + _upsert_chunk(chunk[mid:])
        print('row rejected', e.code, body, flush=True)
        return 0


def upsert(rows):
    total = 0
    for i in range(0, len(rows), 100):
        total += _upsert_chunk(rows[i:i + 100])
    return total


# ---------------------------------------------------------------- main

def collect_group(job):
    cat_key, cat_ar, gkey, label_ar, query = job
    toks = tokens(query)
    grocery = cat_key in GROCERY_CATS
    fns = (jumia, spinneys) if grocery else (jumia,)
    rows = []
    for fn in fns:
        try:
            got = fn(query, toks, grocery)
        except Exception as e:  # noqa: BLE001
            print('store fail', fn.__name__, query, e, file=sys.stderr)
            got = []
        for r in got:
            size = parse_size(r['name'])
            # Unit price only makes sense for weighed/measured goods. For the
            # non-grocery categories keep a per-piece basis only, so a phone is
            # never shown as "EGP per kg" because its name contains 128GB.
            if not grocery and size and size['base_unit'] != 'pc':
                size = None
            up, basis = unit_price(r['price'], size)
            r.update(
                query_key=f'{cat_key}/{gkey}',
                label_ar=label_ar,
                category_key=cat_key,
                category_ar=cat_ar,
                kind=size['base_unit'] if size else None,
                unit_price=up,
                unit_basis=basis,
                **(size or dict(size_text=None, size_value=None, size_unit=None, base_qty=None, base_unit=None)),
            )
            r.pop('base_qty', None)
            r.pop('base_unit', None)
            rows.append(r)
        time.sleep(SLEEP_BETWEEN_STORES)
    return rows


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--limit', type=int, default=0, help='only N groups (debug/chunking)')
    ap.add_argument('--offset', type=int, default=0, help='skip first N groups (chunking)')
    ap.add_argument('--category', default=None, help='only one category key')
    ap.add_argument('--workers', type=int, default=3)
    ap.add_argument('--dry', action='store_true', help='print rows, do not write')
    args = ap.parse_args()

    jobs = []
    for cat_key, cat_ar, groups in CATALOG:
        if args.category and cat_key != args.category:
            continue
        for gkey, label_ar, query in groups:
            jobs.append((cat_key, cat_ar, gkey, label_ar, query))
    if args.offset:
        jobs = jobs[args.offset:]
    if args.limit:
        jobs = jobs[:args.limit]

    started = time.time()
    all_rows, seen_products, seen_rows = [], set(), set()

    def run(job):
        try:
            return collect_group(job)
        except Exception as e:  # noqa: BLE001
            print('group fail', job[2], e, file=sys.stderr)
            return []

    with ThreadPoolExecutor(max_workers=args.workers) as pool:
        for i, rows in enumerate(pool.map(run, jobs), 1):
            for r in rows:
                key = (r['store'], r['url'])
                ukey = (r['query_key'], r['store'], r['name'])
                if key in seen_products or ukey in seen_rows:
                    continue
                seen_products.add(key)
                seen_rows.add(ukey)
                all_rows.append(r)
            if i % 20 == 0 or i == len(jobs):
                print(f'{i}/{len(jobs)} groups, {len(all_rows)} rows, {time.time()-started:.0f}s', flush=True)

    sized = sum(1 for r in all_rows if r.get('unit_price'))
    print(f'collected {len(all_rows)} rows, {sized} with unit price', flush=True)

    if args.dry:
        for r in all_rows[:15]:
            print(json.dumps({k: r[k] for k in ('store', 'query_key', 'name', 'price', 'size_text', 'unit_price', 'unit_basis')}, ensure_ascii=False))
        return

    if all_rows:
        upsert(all_rows)
    # drop rows that stopped being refreshed (removed products / retired keys)
    cutoff = time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime(started - 3 * 86400))
    try:
        status, _ = sb_request(f'/rest/v1/market_prices?fetched_at=lt.{cutoff}', method='DELETE')
        print('cleanup', status)
    except Exception as e:  # noqa: BLE001
        print('cleanup failed', e, file=sys.stderr)
    print('done in %.0fs' % (time.time() - started))


if __name__ == '__main__':
    main()
