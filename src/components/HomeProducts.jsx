import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronDown, Tag, Store, MapPin, PackagePlus } from 'lucide-react'
import { fetchPrices, groupRows, currencyOf, countryOfStore, unitPriceText, sizeAr } from '../lib/market'
import { CATEGORIES } from '../i18n'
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

export default function HomeProducts({ cat, query, listings }) {
  const { settings } = useApp()
  const ar = settings.lang !== 'en'
  const country = settings.country || 'EG'
  const [groups, setGroups] = useState([])
  const [loading, setLoading] = useState(true)
  const [open, setOpen] = useState({})

  useEffect(() => {
    let alive = true
    setLoading(true)
    fetchPrices()
      .then((rows) => alive && setGroups(groupRows(rows.filter((r) => countryOfStore(r.store) === country))))
      .catch(() => alive && setGroups([]))
      .finally(() => alive && setLoading(false))
    return () => { alive = false }
  }, [country])

  const needle = (query || '').trim().toLowerCase()

  const sections = useMemo(() => {
    const cats = cat === 'all' ? CATEGORIES : CATEGORIES.filter((c) => c.id === cat)
    return cats.map((c) => {
      const allowed = MAP[c.id] || []
      let userItems = (listings || []).filter(
        (l) => l.category === c.id && l.status !== 'sold' && (!l.country || l.country === country))
      let prods = allowed.length ? groups.filter((g) => allowed.includes(g.category_key)) : []
      if (needle) {
        userItems = userItems.filter((l) =>
          `${l.title || ''} ${l.description || ''} ${l.city || ''}`.toLowerCase().includes(needle))
        prods = prods.filter((g) =>
          [g.label_ar, g.category_ar, ...g.items.map((i) => `${i.name} ${i.brand || ''}`)]
            .join(' ').toLowerCase().includes(needle))
      }
      return { id: c.id, ar: c.ar, en: c.en, userItems, prods }
    })
  }, [cat, groups, listings, country, needle])

  const shown = sections.filter((s) => s.userItems.length || s.prods.length)
  const totalUsers = sections.reduce((n, s) => n + s.userItems.length, 0)
  const totalProds = sections.reduce((n, s) => n + s.prods.length, 0)

  if (loading && !(listings || []).length) return null

  return (
    <div className="mt-6">
      <div className="flex items-center justify-between mb-2">
        <h2 className="font-display font-extrabold app-text flex items-center gap-2">
          <Tag className="w-5 h-5 text-primary" />
          {ar ? 'الأقسام ومنتجاتها' : 'Sections & their products'}
          <span className="text-primary text-sm">({totalUsers + totalProds})</span>
        </h2>
        <Link to="/prices" className="text-primary text-[11px] font-extrabold">
          {ar ? 'كل الأسعار' : 'All prices'}
        </Link>
      </div>

      <p className="app-muted text-[11px] font-bold mb-2">
        {ar
          ? `كل عرض يضيفه المستخدم يظهر داخل قسمه (${totalUsers} عرض) مع منتجات الأسعار في نفس القسم (${totalProds} نوع).`
          : `Every offer a user adds appears inside its own section (${totalUsers} offers) next to that section's priced products (${totalProds} types).`}
      </p>

      {shown.length === 0 && (
        <div className="surface rounded-2xl border app-line p-4 text-center">
          <p className="app-text font-extrabold text-sm">{ar ? 'لا يوجد شيء في هذا القسم بعد' : 'Nothing in this section yet'}</p>
          <p className="app-muted text-[11px] font-bold mt-1">
            {ar ? 'أضف عرضاً وسيظهر هنا داخل هذا القسم مباشرة.' : 'Add an offer and it appears here in this section.'}
          </p>
          <Link to="/add" className="inline-flex items-center gap-1 mt-2 hero-grad text-white text-[11px] font-extrabold rounded-xl px-3 py-2">
            <PackagePlus className="w-3.5 h-3.5" />{ar ? 'أضف عرض' : 'Add offer'}
          </Link>
        </div>
      )}

      <div className="space-y-2">
        {shown.map((s) => {
          const isOpen = needle ? true : open[s.id]
          return (
            <div key={s.id} className="rounded-2xl surface border app-line overflow-hidden">
              <Link
                to={`/section/${s.id}`}
                onClick={() => needle && setOpen((o) => ({ ...o, [s.id]: !o[s.id] }))}
                className="w-full flex items-center justify-between px-3 py-3 hover:bg-primary/5 transition-colors"
              >
                <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                  <span className="font-extrabold app-text text-sm">{ar ? s.ar : s.en}</span>
                  {s.userItems.length > 0 && (
                    <span className="text-[10px] font-extrabold text-primary">
                      {s.userItems.length} {ar ? 'عرض مستخدم' : 'user offers'}
                    </span>
                  )}
                  {s.prods.length > 0 && (
                    <span className="text-[10px] font-bold text-secondary">
                      {s.prods.length} {ar ? 'نوع بأسعار' : 'priced types'}
                    </span>
                  )}
                </span>
                <span className="flex items-center gap-1 text-[10px] font-extrabold text-primary">
                  {ar ? 'افتح القسم' : 'Open'}
                  <ChevronDown className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                </span>
              </Link>

              {isOpen && (
                <div className="border-t app-line divide-y app-line">
                  {s.userItems.map((l) => {
                    const photo = l.photos?.[0]?.url || l.photos?.[0] || null
                    const cur = currencyOf(l.country || country, ar)
                    return (
                      <Link key={l.id} to={`/listing/${l.id}`} className="group flex items-center gap-2.5 px-3 py-2.5 transition-colors hover:bg-primary/5">
                        {photo ? (
                          <img src={photo} alt="" className="w-10 h-10 rounded-lg object-cover bg-white shrink-0" loading="lazy" />
                        ) : (
                          <span className="w-10 h-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
                            <PackagePlus className="w-4 h-4" />
                          </span>
                        )}
                        <span className="flex-1 min-w-0">
                          <span className="block font-extrabold app-text text-[12px] truncate">{l.title}</span>
                          <span className="block text-[10px] text-secondary font-bold truncate">
                            {ar ? 'عرض مستخدم' : 'User offer'}
                            {l.city ? ` · ${l.city}` : ''}
                          </span>
                        </span>
                        <span className="shrink-0 text-[11px] font-extrabold text-primary">
                          {l.price} {cur}
                        </span>
                      </Link>
                    )
                  })}

                  {s.prods.map((g) => {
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
