#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Morocco pass: read Jumia Morocco's grocery department (/epicerie/), whose
robots.txt explicitly permits an identified bot under 200 requests/minute, and
file each product into the matching catalog product type. Prices are MAD."""
import re
import sys
import time

from fetch_prices import UA_JUMIA, get, ihtml, parse_size, price_value, unit_price, upsert

STORE = 'Jumia Morocco'
PAGES = [f'https://www.jumia.ma/epicerie/?page={n}' for n in range(1, 9)]

# French/Arabic keywords -> catalog group (query_key)
FR = {
    'sucre': 'pantry/sugar', 'lait': 'dairy/milk', 'huile': 'pantry/sunflower-oil',
    'riz': 'pantry/rice', 'farine': 'pantry/flour', 'the vert': 'drinks/green-tea',
    'the': 'drinks/tea', 'cafe': 'drinks/coffee', 'eau': 'drinks/mineral-water',
    'jus': 'drinks/juice', 'pates': 'pantry/pasta', 'couscous': 'pantry/couscous',
    'tomate': 'pantry/tomato-paste', 'sel': 'pantry/salt', 'poivre': 'pantry/black-pepper',
    'cumin': 'pantry/cumin', 'cannelle': 'pantry/cinnamon', 'miel': 'pantry/honey',
    'confiture': 'pantry/jam', 'thon': 'pantry/canned-tuna', 'sardine': 'pantry/sardines',
    'mayonnaise': 'pantry/mayonnaise', 'ketchup': 'pantry/ketchup', 'vinaigre': 'pantry/vinegar',
    'cereales': 'pantry/cereal', 'chocolat': 'bakery-sweets/chocolate',
    'biscuit': 'bakery-sweets/biscuits', 'chips': 'bakery-sweets/chips',
    'yaourt': 'dairy/yogurt', 'beurre': 'pantry/butter', 'fromage': 'dairy/white-cheese',
    'oeufs': 'dairy/eggs', 'savon': 'personal/soap', 'shampoing': 'personal/shampoo',
    'dentifrice': 'personal/toothpaste', 'deodorant': 'personal/deodorant',
    'couches': 'baby/diapers', 'lessive': 'cleaning/detergent-powder',
    'eau de javel': 'cleaning/bleach', 'papier': 'cleaning/toilet-paper',
    'mouchoirs': 'cleaning/tissues', 'poulet': 'meat-fish/chicken',
    'viande': 'meat-fish/beef', 'poisson': 'meat-fish/fish', 'sardines': 'pantry/sardines',
    'dattes': 'pantry/dates', 'amandes': 'pantry/almonds', 'cacahuetes': 'pantry/peanuts',
    'semoule': 'pantry/semolina', 'vermicelle': 'pantry/vermicelli',
}
LABELS = {}
CATS = {}
import catalog
for ck, ca, gs in catalog.CATALOG:
    for g, lab, q in gs:
        LABELS[f'{ck}/{g}'] = lab
        CATS[f'{ck}/{g}'] = (ck, ca)


def match(name):
    low = name.lower()
    best = None
    for kw, key in FR.items():
        if re.search(r'\b' + re.escape(kw) + r'\b', low):
            if best is None or len(kw) > len(best[0]):
                best = (kw, key)
    return best[1] if best else None


def main():
    total = 0
    for url in PAGES:
        html = get(url, UA_JUMIA)
        rows = []
        for art in re.findall(r'<article class="prd[^"]*".*?</article>', html, re.S):
            n = re.search(r'data-gtm-name="([^"]*)"', art)
            p = re.search(r'<div class="prc[^"]*"[^>]*>([^<]+)</div>', art)
            o = re.search(r'<div class="old[^"]*"[^>]*>([^<]+)</div>', art)
            l = re.search(r'href="(/[^"]+\.html)"', art)
            img = re.search(r'data-src="([^"]+)"', art)
            b = re.search(r'data-gtm-brand="([^"]*)"', art)
            if not (n and p and l):
                continue
            name = ihtml.unescape(n.group(1)).strip()
            key = match(name)
            price = price_value(p.group(1))
            if not key or not price:
                continue
            ck, ca = CATS[key]
            size = parse_size(name)
            up, basis = unit_price(price, size)
            row = dict(
                query_key=key, label_ar=LABELS[key], category_key=ck, category_ar=ca,
                store=STORE, name=name, price=price,
                old_price=price_value(o.group(1)) if o else None,
                url='https://www.jumia.ma' + l.group(1),
                image=img.group(1) if img else None,
                brand=ihtml.unescape(b.group(1)).strip() if b else None,
                kind=size['base_unit'] if size else None, unit_price=up, unit_basis=basis,
                **(size or dict(size_text=None, size_value=None, size_unit=None,
                                base_qty=None, base_unit=None)),
            )
            row.pop('base_qty', None)
            row.pop('base_unit', None)
            rows.append(row)
        if rows:
            upsert(rows)
            total += len(rows)
        print(url, '->', len(rows), flush=True)
        time.sleep(2)
    print('morocco total', total)


if __name__ == '__main__':
    main()
