#!/usr/bin/env python3
"""Fayed Plus market-price collector.
Fetches CURRENT product prices from sources that permit automated reading:
- Jumia Egypt: robots.txt explicitly permits scraping with an identified bot UA (<200 RPM).
- Spinneys Egypt: robots.txt permits public search/category HTML (account/cart/api/graphql disallowed; we only read public search HTML).
Writes rows to the Supabase market_prices table (upsert on query_key+store).
Runs locally or in GitHub Actions on a schedule. No credentials beyond the anon key (RLS permits).
"""
import json, re, sys, time, urllib.request, urllib.parse, html as ihtml

SUPABASE_URL = 'https://kvzkmigfjpkyeyfaocpv.supabase.co'
SUPABASE_KEY = 'sb_publishable_jXZbbn-mdxF96uDI6R_bmw_yGwyah6S'

UA_JUMIA = 'FayedPlusPriceBot/1.0 (+https://chatreem-app-eg.github.io/fayed-plus/; contact: momosaber1992@gmail.com)'
UA_HTML = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36 FayedPlusPriceBot/1.0 (+https://chatreem-app-eg.github.io/fayed-plus/)'

# Common-basket queries; label_ar is what the app shows as the product group name.
QUERIES = [
    ('sugar', 'سكر'),
    ('rice', 'أرز'),
    ('sunflower oil', 'زيت عباد الشمس'),
    ('tea lipton', 'شاي ليبتون'),
    ('nescafe', 'نسكافيه'),
    ('milk', 'لبن'),
    ('pasta', 'مكرونة'),
    ('ariel', 'مسحوق غسيل أريال'),
    ('coca cola', 'كوكاكولا'),
    ('eggs', 'بيض'),
]

def get(url, ua, tries=2):
    for t in range(tries):
        try:
            req = urllib.request.Request(url, headers={'User-Agent': ua, 'Accept-Language': 'en-US,en;q=0.9'})
            with urllib.request.urlopen(req, timeout=25) as r:
                return r.read().decode('utf-8', 'ignore')
        except Exception as e:
            print('fetch fail', url, e, file=sys.stderr)
            time.sleep(3)
    return ''

def num(s):
    s = re.sub(r'[^\d.]', '', s.replace(',', ''))
    return float(s) if s else None

def jumia(query):
    url = 'https://www.jumia.com.eg/catalog/?q=' + urllib.parse.quote(query)
    h = get(url, UA_JUMIA)
    rows = []
    for art in re.findall(r'<article class="prd[^"]*".*?</article>', h, re.S)[:8]:
        m = re.search(r'data-gtm-name="([^"]+)"', art) or re.search(r'<div class="name[^"]*">([^<]+)</div>', art)
        p = re.search(r'<div class="prc[^"]*"[^>]*>([^<]+)</div>', art)
        o = re.search(r'<div class="old[^"]*"[^>]*>([^<]+)</div>', art)
        a = re.search(r'href="(/[^"]+\.html)"', art)
        img = re.search(r'data-src="([^"]+)"', art)
        cat = re.search(r'data-gtm-category="([^"]*)"', art)
        if cat and 'grocery' not in cat.group(1).lower() and 'food' not in cat.group(1).lower():
            continue
        if m and p:
            price = num(p.group(1))
            if price:
                rows.append(dict(store='Jumia Egypt', name=ihtml.unescape(m.group(1)).strip(),
                                 price=price, old_price=num(o.group(1)) if o else None,
                                 url='https://www.jumia.com.eg' + a.group(1) if a else None,
                                 image=img.group(1) if img else None))
    return rows

def spinneys(query):
    url = 'https://spinneys-egypt.com/en/search?q=' + urllib.parse.quote(query)
    h = get(url, UA_HTML)
    rows = []
    for art in re.findall(r'<article[^>]*>.*?</article>', h, re.S):
        m = re.search(r'text-black font-medium">([^<]+)</p>', art)
        p = re.search(r'<bdi dir="ltr">([\d,.]+)</bdi>\s*EGP', art)
        a = re.search(r'href="(/en/[^"]+\.html)"', art)
        img = re.search(r'(https://mcprod\.spinneys-egypt\.com/media/catalog/product/[^"\s]+)', art)
        if m and p:
            price = num(p.group(1))
            if price:
                rows.append(dict(store='Spinneys Egypt', name=ihtml.unescape(m.group(1)).strip(),
                                 price=price, old_price=None,
                                 url='https://spinneys-egypt.com' + a.group(1) if a else None,
                                 image=img.group(1) if img else None))
        if len(rows) >= 5:
            break
    return rows

def upsert(rows):
    if not rows:
        return
    body = json.dumps(rows, ensure_ascii=False).encode()
    req = urllib.request.Request(
        SUPABASE_URL + '/rest/v1/market_prices?on_conflict=query_key,store',
        data=body, method='POST',
        headers={'apikey': SUPABASE_KEY, 'Authorization': 'Bearer ' + SUPABASE_KEY,
                 'Content-Type': 'application/json', 'Prefer': 'resolution=merge-duplicates'})
    with urllib.request.urlopen(req, timeout=30) as r:
        print('upsert', r.status, len(rows), 'rows')

def main():
    out = []
    for qkey, label_ar in QUERIES:
        got = []
        for fn in (jumia, spinneys):
            try:
                rs = fn(qkey)
                for r in rs:
                    r['query_key'] = qkey
                    r['label_ar'] = label_ar
                got.extend(rs)
                time.sleep(1)  # polite pacing, far under any rate limit
            except Exception as e:
                print('store fail', fn.__name__, qkey, e, file=sys.stderr)
        # keep the best (first/top-ranked) match per store for this query
        seen = {}
        for r in got:
            seen.setdefault(r['store'], r)
        out.extend(seen.values())
        print(qkey, {s: v['price'] for s, v in seen.items()})
    upsert(out)
    print('done', len(out), 'rows')

if __name__ == '__main__':
    main()
