#!/usr/bin/env python3
"""Repair/maintenance workers directory from OpenStreetMap (ODbL 1.0).
Free public Overpass API, no key. Only public business listings that carry a phone.
Usage: python3 scripts/osm_workers.py [--from-file raw.json]"""
import json, math, os, sys, urllib.parse, urllib.request
from datetime import datetime, timezone

OUT = os.path.join(os.path.dirname(__file__), '..', 'public', 'data', 'repair-workers.json')
QUERY = '''[out:json][timeout:120];
area["ISO3166-1"="%s"][admin_level=2]->.a;
(node["craft"~"^(electronics_repair|car_repair|plumber|hvac|electrician|carpenter|key_cutting|watchmaker|shoe_repair|tailor|joiner|painter|metal_construction|glaziery|gardener|photographer)$"](area.a);
 node["shop"~"^(car_repair|electronics|mobile_phone|computer|appliance|hardware|doityourself|watchmaker|shoe_repair|tailor|bicycle|car_parts)$"](area.a););
out center tags;'''
COUNTRIES = [('EG', 'مصر'), ('MA', 'المغرب')]
SPECIALTIES = {
 'car_repair': ('car', 'ميكانيكا وسيارات'), 'car_parts': ('car', 'قطع غيار سيارات'),
 'electronics_repair': ('electronics', 'صيانة إلكترونيات'), 'electronics': ('electronics', 'أجهزة كهربائية وإلكترونيات'),
 'appliance': ('electronics', 'أجهزة منزلية'), 'mobile_phone': ('mobile', 'موبايلات'),
 'computer': ('computer', 'كمبيوتر ولابتوب'), 'bicycle': ('bike', 'دراجات'),
 'hardware': ('hardware', 'أدوات وعدد'), 'doityourself': ('hardware', 'أدوات وعدد'),
 'metal_construction': ('metal', 'حدادة وتشكيل معادن'), 'plumber': ('plumbing', 'سباكة'),
 'electrician': ('electric', 'كهرباء'), 'carpenter': ('carpentry', 'نجارة'), 'joiner': ('carpentry', 'نجارة'),
 'tailor': ('tailor', 'خياطة وترزي'), 'watchmaker': ('watch', 'ساعات'), 'shoe_repair': ('shoes', 'أحذية'),
 'key_cutting': ('keys', 'مفاتيح'), 'hvac': ('hvac', 'تكييف وتبريد'), 'painter': ('paint', 'دهانات'),
 'glaziery': ('glass', 'زجاج'), 'gardener': ('garden', 'حدائق'), 'photographer': ('photo', 'تصوير'),
}
GOVS = {
 'EG': [('القاهرة',30.0444,31.2357),('الجيزة',30.0131,31.2089),('الإسكندرية',31.2001,29.9187),('القليوبية',30.4641,31.1848),
        ('الشرقية',30.5877,31.5020),('الدقهلية',31.0409,31.3785),('الغربية',30.7865,31.0004),('المنوفية',30.5544,31.0090),
        ('البحيرة',31.0341,30.4682),('كفر الشيخ',31.1117,30.9396),('دمياط',31.4165,31.8133),('بورسعيد',31.2653,32.3019),
        ('الإسماعيلية',30.5965,32.2715),('السويس',29.9668,32.5498),('شمال سيناء',31.1316,33.7984),('جنوب سيناء',28.2417,33.6222),
        ('الفيوم',29.3084,30.8428),('بني سويف',29.0661,31.0994),('المنيا',28.1099,30.7503),('أسيوط',27.1809,31.1837),
        ('سوهاج',26.5591,31.6957),('قنا',26.1551,32.7160),('الأقصر',25.6872,32.6396),('أسوان',24.0889,32.8998),
        ('البحر الأحمر',27.2579,33.8116),('الوادي الجديد',25.4514,30.5464),('مطروح',31.3543,27.2373)],
 'MA': [('الدار البيضاء',33.5731,-7.5898),('الرباط',34.0209,-6.8416),('مراكش',31.6295,-7.9811),('فاس',34.0331,-5.0003),
        ('طنجة',35.7595,-5.8340),('أكادير',30.4278,-9.5981),('مكناس',33.8935,-5.5473),('وجدة',34.6814,-1.9086),
        ('تطوان',35.5785,-5.3684),('القنيطرة',34.2610,-6.5802),('سلا',34.0531,-6.7985),('الجديدة',33.2316,-8.5007),
        ('بني ملال',32.3373,-6.3498),('الناظور',35.1681,-2.9335),('خريبكة',32.8811,-6.9063),('العيون',27.1253,-13.1848)],
}

def nearest(lat, lon, table):
    best, bd = '', 1e18
    for name, glat, glon in table:
        d = (lat-glat)**2 + ((lon-glon)*math.cos(math.radians(lat)))**2
        if d < bd: best, bd = name, d
    return best, math.sqrt(bd)*111.0

def phone_of(t):
    for k in ('phone','contact:phone','contact:mobile','mobile'):
        v = (t.get(k) or '').strip()
        if v: return v.split(';')[0].strip()
    return ''

def norm_phone(raw, iso):
    d = ''.join(c for c in raw if c.isdigit() or c == '+')
    if d.startswith('00'): d = '+' + d[2:]
    if not d.startswith('+'):
        if iso == 'EG' and d.startswith('0') and len(d) >= 10: d = '+20' + d[1:]
        elif iso == 'MA' and d.startswith('0') and len(d) >= 9: d = '+212' + d[1:]
    return d

def fetch(iso):
    data = urllib.parse.urlencode({'data': QUERY % iso}).encode()
    req = urllib.request.Request('https://overpass-api.de/api/interpreter', data=data,
        headers={'Accept':'application/json','User-Agent':'FayedPlus/1.0 (+https://chatreem-app-eg.github.io/fayed-plus/)'})
    with urllib.request.urlopen(req, timeout=180) as r:
        return json.load(r).get('elements', [])

def build(raw=None):
    rows, raw = [], raw or {}
    for iso, _ in COUNTRIES:
        els = raw.get(iso)
        if els is None:
            try: els = fetch(iso)
            except Exception as e:
                print('fetch failed', iso, e); continue
        print(iso, 'elements', len(els))
        for e in els:
            t = e.get('tags') or {}
            kind = t.get('craft') or t.get('shop') or ''
            if kind not in SPECIALTIES: continue
            name = (t.get('name:ar') or t.get('name') or t.get('name:en') or '').strip()
            praw = phone_of(t)
            if not name or not praw: continue
            lat = e.get('lat') or (e.get('center') or {}).get('lat')
            lon = e.get('lon') or (e.get('center') or {}).get('lon')
            gov = (t.get('addr:state') or '').strip()
            if lat is not None and not gov:
                g, dist = nearest(lat, lon, GOVS[iso])
                gov = g if dist < 90 else ''
            skey, sar = SPECIALTIES[kind]
            rows.append({'id': '%s/%s' % (e['type'], e['id']), 'country': iso, 'name': name,
                'name_en': (t.get('name:en') or '').strip(), 'specialty': skey, 'specialty_ar': sar,
                'city': (t.get('addr:city') or t.get('addr:town') or t.get('addr:suburb') or '').strip(),
                'gov': gov, 'street': (t.get('addr:street') or '').strip(),
                'phone': norm_phone(praw, iso), 'phone_display': praw,
                'website': (t.get('website') or t.get('contact:website') or '').strip(),
                'hours': (t.get('opening_hours') or '').strip(), 'lat': lat, 'lon': lon})
    seen, out = set(), []
    for r in rows:
        k = (r['name'], r['phone'])
        if k in seen: continue
        seen.add(k); out.append(r)
    out.sort(key=lambda r: (r['country'], r['specialty'], r['name']))
    doc = {'source':'OpenStreetMap','attribution':'(c) OpenStreetMap contributors, ODbL 1.0',
           'license_url':'https://www.openstreetmap.org/copyright',
           'generated_at': datetime.now(timezone.utc).isoformat(timespec='seconds'),
           'count': len(out), 'rows': out}
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    json.dump(doc, open(OUT,'w',encoding='utf-8'), ensure_ascii=False, separators=(',',':'))
    print('wrote', OUT, len(out))

if __name__ == '__main__':
    raw = None
    if '--from-file' in sys.argv:
        raw = {'EG': json.load(open(sys.argv[sys.argv.index('--from-file')+1]))['elements']}
    build(raw)
