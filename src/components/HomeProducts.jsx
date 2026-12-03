import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronDown, Tag, Store, ChevronLeft } from 'lucide-react'
import { fetchPrices, groupRows, currencyOf, countryOfStore, unitPriceText, sizeAr } from '../lib/market'
import { useApp } from '../hooks/useApp'

// Home category id -> market-price category keys that belong in that section.
const MAP = {
  supermarket: ['pantry', 'drinks', 'frozen', 'cleaning', 'personal', 'baby', 'pets'],
  dairy: ['dairy'],
  bakery: ['bakery-sweets'],
  food: ['produce', 'meat-fish'],
  electronics: ['electronics', 'appliances'],
  furniture: ['furniture'],
  equipment: ['equipment'],
  clothing: ['clothing'],
  other: ['other'],
}

const PRICE_CAT_AR = {
  pantry: 'بقالة', drinks: 'مشروبات', frozen: 'مجمدات', cleaning: 'منظفات ومنزل',
  personal: 'عناية شخصية', baby: 'مستلزمات أطفال', pets: 'حيوانات أليفة', dairy: 'ألبان وبيض',
  'bakery-sweets': 'مخبوزات وحلويات', produce: 'خضار وفاكهة', 'meat-fish': 'لحوم وأسماك',
  electronics: 'إلكترونيات', appliances: 'أجهزة منزلية', furniture: 'أثاث', clothing: 'ملابس',
  equipment: 'معدات وأدوات', other: 'أخرى',
}

export default function HomeProducts({ cat, query }) {
  const { settings } = useApp()
  const ar = settings.lang !== 'en'
  const [groups, setGroups] = useState([])
  const [loading, setLoading] = useState(true)
  const [open, setOpen] = useState({})

  const country = settings.country || 'EG'

  useEffect(() => {
    let alive = true
    fetchPrices()
      .then((rows) => alive && setGroups(groupRows(rows.filter((r) => countryOfStore(r.store) === country))))
      .catch(() => alive && setGroups([]))
      .finally(() => alive && setLoading(false))
    return () => { alive = false }
  }, [country])

  const allowed = cat === 'all' ? null : MAP[cat] || []

  const visible = useMemo(() => {
    let rows = groups
    if (allowed) rows = rows.filter((g) => allowed.includes(g.category_key))
    const needle = (query || '').trim().toLowerCase()
    if (needle) {
      rows = rows.filter((g) =>
        [g.label_ar, g.category_ar, ...g.items.map((i) => `${i.name} ${i.brand || ''}`)]
          .join(' ')
          .toLowerCase()
          .includes(needle))
    }
    return rows
  }, [groups, allowed, query])

  const sections = useMemo(() => {
    const m = new Map()
    for (const g of visible) {
      const k = g.category_key || 'other'
      if (!m.has(k)) m.set(k, [])
      m.get(k).push(g)
    }
    return [...m.entries()].sort((a, b) => b[1].length - a[1].length)
  }, [visible])

  if (loading) return null
  if (!groups.length) return null

  const searching = (query || '').trim().length > 0

  return (
    <div className="mt-6">
      <div className="flex items-center justify-between mb-2">
        <h2 className="font-display font-extrabold app-text flex items-center gap-2">
          <Tag className="w-5 h-5 text-primary" />
          {ar ? 'المنتجات بأسعارها' : 'Products & prices'}
          <span className="text-primary text-sm">({visible.length})</span>
        </h2>
        <Link to="/prices" className="text-primary text-[11px] font-extrabold">
          {ar ? 'كل الأسعار' : 'All prices'}
        </Link>
      </div>

      {!searching && cat === 'all' && (
        <p className="app-muted text-[11px] font-bold mb-2">
          {ar ? 'كل نوع منتج في قسمه — اضغط القسم لعرض كل منتجاته وأسعارها.' : 'Every product type in its section — tap a section to see all its products and prices.'}
        </p>
      )}

      {visible.length === 0 && (
        <div className="surface rounded-2xl border app-line p-4 text-center">
          <p className="app-text font-extrabold text-sm">
            {ar ? 'لا منتجات بأسعار في هذا القسم بعد' : 'No priced products in this section yet'}
          </p>
          <p className="app-muted text-[11px] font-bold mt-1">
            {ar
              ? 'الأسعار تأتي من متاجر تسمح بالقراءة الآلية (جوميا مصر، سبينيس مصر، جوميا المغرب) — وهذا القسم ليس فيه منتجات مسعّرة حالياً.'
              : 'Prices come from stores that allow automated reading; this section has no priced products yet.'}
          </p>
        </div>
      )}

      <div className="space-y-2">
        {sections.map(([key, list]) => {
          const isOpen = searching || open[key]
          return (
            <div key={key} className="rounded-2xl surface border app-line overflow-hidden">
              <button
                onClick={() => setOpen((o) => ({ ...o, [key]: !o[key] }))}
                className="w-full flex items-center justify-between px-3 py-3"
              >
                <span className="flex items-center gap-2">
                  <span className="font-extrabold app-text text-sm">{PRICE_CAT_AR[key] || key}</span>
                  <span className="text-[10px] font-bold text-secondary">
                    {list.length} {ar ? 'نوع' : 'types'} · {list.reduce((n, g) => n + g.items.length, 0)} {ar ? 'عرض' : 'offers'}
                  </span>
                </span>
                <ChevronDown className={`w-4 h-4 text-secondary transition-transform ${isOpen ? 'rotate-180' : ''}`} />
              </button>

              {isOpen && (
                <div className="border-t app-line divide-y app-line">
                  {list.map((g) => {
                    const best = g.cheapest
                    const cur = currencyOf(countryOfStore(best.store), ar)
                    return (
                      <Link
                        key={g.key}
                        to={`/prices/${country}/${g.category_key}/${g.key}`}
                        className="group flex items-center gap-2.5 px-3 py-2.5 transition-colors hover:bg-primary/5"
                      >
                        {g.image ? (
                          <img src={g.image} alt="" className="w-10 h-10 rounded-lg object-contain bg-white shrink-0" loading="lazy" />
                        ) : (
                          <span className="w-10 h-10 rounded-lg surface-2 shrink-0" />
                        )}
                        <span className="flex-1 min-w-0">
                          <span className="block font-extrabold app-text text-[12px] truncate">
                            {g.label_ar}
                            {g.bestUnit ? <span className="app-muted font-bold"> · {sizeAr(g.bestUnit)}</span> : null}
                          </span>
                          <span className="block text-[10px] text-secondary font-bold truncate">
                            {g.stores.length} {ar ? 'متجر' : 'stores'} · {best.price} {cur}
                            {g.bestUnit && g.bestUnit.unit_price ? ` · ${unitPriceText(g.bestUnit, ar ? 'ar' : 'en')}` : ''}
                          </span>
                        </span>
                        <span className="shrink-0 flex items-center gap-1 text-[10px] font-extrabold text-primary">
                          <Store className="w-3 h-3" />
                          {g.items.length}
                          <ChevronLeft className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity" />
                        </span>
                      </Link>
                    )
                  })}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
