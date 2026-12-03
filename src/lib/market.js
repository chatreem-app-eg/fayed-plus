// ── Market price helpers: category order, Arabic size/unit text, grouping ──
import { supabase } from './supabase'
import { COUNTRIES } from '../i18n'

export const CATEGORY_ORDER = [
  'pantry', 'dairy', 'drinks', 'bakery-sweets', 'produce', 'meat-fish', 'frozen',
  'cleaning', 'personal', 'baby', 'pets',
  'electronics', 'appliances', 'furniture', 'clothing', 'equipment', 'other',
]

const FIELDS =
  'query_key,label_ar,category_key,category_ar,store,name,price,old_price,url,image,brand,size_text,size_value,size_unit,unit_price,unit_basis,fetched_at'

/** Read every price row, paging past the 1000-row REST cap. */
export async function fetchPrices() {
  const page = 1000
  let from = 0
  let all = []
  for (let i = 0; i < 12; i++) {
    const { data, error } = await supabase
      .from('market_prices')
      .select(FIELDS)
      .order('query_key', { ascending: true })
      .range(from, from + page - 1)
    if (error) throw error
    all = all.concat(data || [])
    if (!data || data.length < page) break
    from += page
  }
  return all
}

export const SIZE_AR = { kg: 'كجم', g: 'جم', L: 'لتر', ml: 'مل', pcs: 'قطعة' }
export const UNIT_AR = { kg: 'كجم', L: 'لتر', pc: 'قطعة' }

/** "1.5 kg" -> "1.5 كجم" (falls back to the store's own text). */
export function sizeAr(row) {
  const { size_value: v, size_unit: u, size_text: t } = row
  if (v && u && SIZE_AR[u]) {
    const n = Number(v)
    const num = Number.isInteger(n) ? String(n) : String(Number(n.toFixed(2)))
    return `${num} ${SIZE_AR[u]}`
  }
  return t || ''
}

/** Arabic product + variety name built from the Arabic type, brand and size. */
export function nameAr(row) {
  const size = sizeAr(row)
  return [row.label_ar, size].filter(Boolean).join(' ')
}

export function unitPriceText(row, lang = 'ar') {
  if (!row.unit_price || !row.unit_basis) return null
  const per = UNIT_AR[row.unit_basis] || row.unit_basis
  const val = Number(row.unit_price)
  const shown = val >= 100 ? Math.round(val) : val.toFixed(2)
  const sym = currencyOf(countryOfStore(row.store), lang === 'ar')
  return lang === 'ar' ? `${shown} ${sym} / ${per}` : `${sym} ${shown} / ${per}`
}

/** Group rows into comparable product types. */
export function groupRows(rows) {
  const map = new Map()
  for (const r of rows) {
    let g = map.get(r.query_key)
    if (!g) {
      g = {
        key: r.query_key,
        label_ar: r.label_ar,
        category_key: r.category_key,
        category_ar: r.category_ar,
        items: [],
      }
      map.set(r.query_key, g)
    }
    g.items.push(r)
  }
  for (const g of map.values()) {
    // The comparable unit for this product type: kg, litre or piece.
    const counts = {}
    for (const i of g.items) if (i.unit_basis) counts[i.unit_basis] = (counts[i.unit_basis] || 0) + 1
    g.basis = Object.keys(counts).sort((a, b) => counts[b] - counts[a])[0] || null
    g.items.sort((a, b) => {
      const sa = a.unit_basis === g.basis && a.unit_price ? a.unit_price : Infinity
      const sb = b.unit_basis === g.basis && b.unit_price ? b.unit_price : Infinity
      if (sa !== sb) return sa - sb
      return a.price - b.price
    })
    const withUnit = g.items.filter((i) => i.unit_price && i.unit_basis === g.basis)
    g.bestUnit = withUnit[0] || null
    g.cheapest = g.items.reduce((a, b) => (b.price < a.price ? b : a), g.items[0])
    g.stores = [...new Set(g.items.map((i) => i.store))]
    g.image = (withUnit[0] || g.items[0]).image
    g.lastSeen = g.items.reduce((a, b) => (a.fetched_at > b.fetched_at ? a : b)).fetched_at
  }
  return [...map.values()]
}

export function categoriesOf(groups) {
  const map = new Map()
  for (const g of groups) {
    const k = g.category_key || 'other'
    if (!map.has(k)) map.set(k, { key: k, label: g.category_ar || k, count: 0 })
    map.get(k).count += 1
  }
  const order = (k) => {
    const i = CATEGORY_ORDER.indexOf(k)
    return i === -1 ? 99 : i
  }
  return [...map.values()].sort((a, b) => order(a.key) - order(b.key))
}

export function fmtDate(iso, lang = 'ar') {
  if (!iso) return ''
  try {
    return new Date(iso).toLocaleString(lang === 'ar' ? 'ar-EG' : 'en-GB', {
      dateStyle: 'medium',
      timeStyle: 'short',
    })
  } catch {
    return ''
  }
}

export const STORE_META = {
  'Jumia Egypt': {
    ar: 'جوميا مصر',
    site: 'https://www.jumia.com.eg',
    note_ar: 'متجر إلكتروني — توصيل للمنازل',
    branches_ar: null,
    country: 'EG',
  },
  'Spinneys Egypt': {
    ar: 'سبينيس مصر',
    site: 'https://spinneys-egypt.com',
    note_ar: 'سوبر ماركت — فروع داخل مصر',
    branches_ar: 'https://spinneys-egypt.com/en/stores',
    country: 'EG',
  },
  'Jumia Morocco': {
    ar: 'جوميا المغرب',
    site: 'https://www.jumia.ma',
    note_ar: 'متجر إلكتروني — توصيل داخل المغرب',
    branches_ar: null,
    country: 'MA',
  },
}

export function countryOfStore(store) {
  return STORE_META[store]?.country || 'EG'
}

export function currencyOf(code, ar = true) {
  const c = COUNTRIES.find((x) => x.code === code)
  if (!c) return ar ? 'ج.م' : 'EGP'
  return ar ? c.symbolAr : c.symbolEn
}
