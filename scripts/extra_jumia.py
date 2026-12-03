#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Extra breadth pass: read Jumia Egypt grocery listing pages and file each
product into the closest product group of our catalog.

Jumia's robots.txt allows an identified bot to read public pages (<200 req/min);
we read a small number of listing pages, one request every ~2 seconds.

Products that cannot be matched to a known product type with a whole-word match
are dropped instead of being forced into a group.
"""
import json
import re
import sys
import time
import urllib.parse
import urllib.request

from catalog import CATALOG
from fetch_prices import (UA_JUMIA, get, ihtml, parse_size, price_value,
                          unit_price, upsert)

# Listing pages worth reading (grocery / fresh departments).
PAGES = (
    [f'https://www.jumia.com.eg/groceries/?page={n}' for n in range(1, 19)] +
    [f'https://www.jumia.com.eg/fresh/?page={n}' for n in range(1, 3)] +
    [f'https://www.jumia.com.eg/mlp-fine-store/?page={n}' for n in range(1, 3)]
)

GROCERY_CATS = {'pantry', 'dairy', 'drinks', 'bakery-sweets', 'cleaning',
                'personal', 'baby', 'produce', 'meat-fish', 'frozen', 'pets'}

# phrase -> (query_key, label_ar, category_key, category_ar), longest phrase wins
INDEX = []
for cat_key, cat_ar, groups in CATALOG:
    if cat_key not in GROCERY_CATS:
        continue
    for gkey, label_ar, query in groups:
        INDEX.append((query.lower(), f'{cat_key}/{gkey}', label_ar, cat_key, cat_ar))
INDEX.sort(key=lambda x: len(x[0]), reverse=True)


def match(name):
    low = ' ' + re.sub(r'[^a-z0-9 ]+', ' ', name.lower()) + ' '
    for phrase, key, label, cat_key, cat_ar in INDEX:
        if ' ' + phrase + ' ' in low:
            return key, label, cat_key, cat_ar
    return None


def cards(html):
    for art in re.findall(r'<article class="prd[^"]*".*?</article>', html, re.S):
        name = re.search(r'data-gtm-name="([^"]*)"', art)
        price = re.search(r'<div class="prc[^"]*"[^>]*>([^<]+)</div>', art)
        old = re.search(r'<div class="old[^"]*"[^>]*>([^<]+)</div>', art)
        link = re.search(r'href="(/[^"]+\.html)"', art)
        img = re.search(r'data-src="([^"]+)"', art)
        brand = re.search(r'data-gtm-brand="([^"]*)"', art)
        if not (name and price and link):
            continue
        p = price_value(price.group(1))
        if not p:
            continue
        yield dict(
            name=ihtml.unescape(name.group(1)).strip(),
            price=p,
            old_price=price_value(old.group(1)) if old else None,
            url='https://www.jumia.com.eg' + link.group(1),
            image=img.group(1) if img else None,
            brand=ihtml.unescape(brand.group(1)).strip() if brand else None,
        )


def main():
    rows, seen = [], set()
    for url in PAGES:
        html = get(url, UA_JUMIA)
        n = 0
        page_rows = []
        for c in cards(html):
            m = match(c['name'])
            if not m:
                continue
            key, label, cat_key, cat_ar = m
            if (c['url']) in seen:
                continue
            seen.add(c['url'])
            size = parse_size(c['name'])
            up, basis = unit_price(c['price'], size)
            c.update(
                query_key=key, label_ar=label, category_key=cat_key, category_ar=cat_ar,
                store='Jumia Egypt', kind=size['base_unit'] if size else None,
                unit_price=up, unit_basis=basis,
                **(size or dict(size_text=None, size_value=None, size_unit=None,
                                base_qty=None, base_unit=None)),
            )
            c.pop('base_qty', None)
            c.pop('base_unit', None)
            rows.append(c)
            page_rows.append(c)
            n += 1
        print(url, '->', n, 'matched', flush=True)
        if page_rows:
            upsert(page_rows)
        time.sleep(2)
    print('total', len(rows), flush=True)


if __name__ == '__main__':
    main()
