import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Search, ChevronRight, Store, PackagePlus, Tag } from 'lucide-react'
import { CATEGORIES } from '../i18n'
import CategoryIcon from '../components/CategoryIcon'
import { fetchPrices, groupRows, currencyOf, countryOfStore, unitPriceText, sizeAr } from '../lib/market'
import { useLiveShared } from '../lib/useLive'
import { useApp } from '../hooks/useApp'
import ClothingCatalog, { clothingMatches } from '../components/ClothingCatalog'
import { SECTION_PRICE_MAP } from '../lib/sections'

const MAP = SECTION_PRICE_MAP

export default function Section() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { settings } = useApp()
  const ar = settings.lang !== 'en'
  const country = settings.country || 'EG'
  const cat = CATEGORIES.find((c) => c.id === id)
  const { data: listings } = useLiveShared('listings', { order: '-createdAt', limit: 200 })

  const [groups, setGroups] = useState([])
  const [loading, setLoading] = useState(true)
  const [q, setQ] = useState('')

  useEffect(() => {
    let alive = true
    fetchPrices()
      .then((rows) => alive && setGroups(groupRows(rows.filter((r) => countryOfStore(r.store) === country))))
      .catch(() => alive && setGroups([]))
      .finally(() => alive && setLoading(false))
    return () => { alive = false }
  }, [country])

  const needle = q.trim().toLowerCase()
  const allowed = MAP[id] || []

  const userItems = useMemo(() => {
    let rows = (listings || []).filter(
      (l) => l.category === id && l.status !== 'sold' && (!l.country || l.country === country))
    if (needle) rows = rows.filter((l) => `${l.title || ''} ${l.description || ''} ${l.city || ''}`.toLowerCase().includes(needle))
    return rows
  }, [listings, id, country, needle])

  const prods = useMemo(() => {
    let rows = allowed.length ? groups.filter((g) => allowed.includes(g.category_key)) : []
    if (needle) {
      rows = rows.filter((g) =>
        [g.label_ar, g.category_ar, ...g.items.map((i) => `${i.name} ${i.brand || ''}`)].join(' ').toLowerCase().includes(needle))
    }
    return rows
  }, [groups, allowed, needle])

  if (!cat) {
    return (
      <div className="h-full flex items-center justify-center">
        <p className="app-muted font-bold">{ar ? 'القسم غير موجود' : 'Section not found'}</p>
      </div>
    )
  }

  return (
    <div className="h-full overflow-y-auto pb-28">
      <div className="max-w-3xl mx-auto px-4 md:px-6 pt-4">
        <button onClick={() => navigate('/')} className="app-muted text-[11px] font-extrabold flex items-center gap-1 mb-3">
          <ChevronRight className="w-3.5 h-3.5" />
          {ar ? 'كل الأقسام' : 'All sections'}
        </button>

        <div className="flex items-center gap-3">
          <CategoryIcon id={cat.id} className="w-14 h-14" iconSize="w-7 h-7" />
          <div className="min-w-0">
            <h1 className="font-display font-extrabold app-text text-xl">{ar ? cat.ar : cat.en}</h1>
            <p className="app-muted text-[11px] font-bold mt-0.5">
              {id === 'clothing' ? `${clothingMatches('').length} ${ar ? 'قطعة · ' : 'items · '}` : ''}{userItems.length} {ar ? 'عرض مستخدم' : 'user offers'} · {prods.length} {ar ? 'نوع بأسعار' : 'priced types'}
            </p>
          </div>
        </div>

        <div className="mt-3 relative">
          <Search className="w-4 h-4 absolute top-1/2 -translate-y-1/2 start-3 text-secondary" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={ar ? `ابحث داخل ${cat.ar}…` : `Search in ${cat.en}…`}
            className="w-full h-11 rounded-2xl surface border app-line ps-9 pe-3 text-sm font-bold app-text outline-none focus:ring-2 ring-primary/30"
          />
        </div>

        {id === 'repair' && (
          <Link to="/workers" className="mt-4 flex items-center gap-3 rounded-2xl hero-grad text-white p-3.5 shadow-md">
            <span className="text-2xl">🔧</span>
            <span className="flex-1">
              <span className="block font-extrabold text-sm">{ar ? 'دليل الفنيين والورش' : 'Workers & workshops directory'}</span>
              <span className="block text-[11px] text-white/85 font-bold">{ar ? 'مصر والمغرب، اتصال مباشر' : 'Egypt & Morocco, call directly'}</span>
            </span>
            <ChevronRight className="w-4 h-4 rotate-180" />
          </Link>
        )}

        {id === 'clothing' && <ClothingCatalog ar={ar} needle={needle} />}

        {userItems.length > 0 && (
          <div className="mt-4">
            <h2 className="font-display font-extrabold app-text text-sm mb-2 flex items-center gap-1">
              <PackagePlus className="w-4 h-4 text-primary" />
              {ar ? 'عروض المستخدمين' : 'User offers'}
              <span className="text-primary">({userItems.length})</span>
            </h2>
            <div className="space-y-2">
              {userItems.map((l) => {
                const photo = l.photos?.[0]?.url || l.photos?.[0] || null
                const cur = currencyOf(l.country || country, ar)
                return (
                  <Link key={l.id} to={`/listing/${l.id}`} className="flex items-center gap-2.5 rounded-2xl surface border app-line p-2.5 hover:border-primary/40 transition-colors">
                    {photo ? (
                      <img src={photo} alt="" className="w-12 h-12 rounded-xl object-cover bg-white shrink-0" loading="lazy" />
                    ) : (
                      <span className="w-12 h-12 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                        <PackagePlus className="w-5 h-5" />
                      </span>
                    )}
                    <span className="flex-1 min-w-0">
                      <span className="block font-extrabold app-text text-[13px] truncate">{l.title}</span>
                      <span className="block text-[10px] text-secondary font-bold truncate">
                        {[l.city, l.quantity].filter(Boolean).join(' · ') || (ar ? 'عرض مستخدم' : 'User offer')}
                      </span>
                    </span>
                    <span className="shrink-0 font-extrabold text-primary text-sm">{l.price} {cur}</span>
                  </Link>
                )
              })}
            </div>
          </div>
        )}

        <div className="mt-5">
          <h2 className="font-display font-extrabold app-text text-sm mb-2 flex items-center gap-1">
            <Tag className="w-4 h-4 text-primary" />
            {ar ? 'منتجات وأسعار' : 'Products & prices'}
            <span className="text-primary">({prods.length})</span>
          </h2>

          {loading ? (
            <p className="app-muted font-bold text-sm py-6 text-center">{ar ? 'جاري التحميل…' : 'Loading…'}</p>
          ) : prods.length === 0 ? (
            <div className="rounded-2xl surface border app-line p-4 text-center">
              <p className="app-text font-extrabold text-sm">{ar ? 'لا منتجات بأسعار في هذا القسم' : 'No priced products in this section'}</p>
              <p className="app-muted text-[11px] font-bold mt-1">
                {ar
                  ? 'هذا القسم للعروض التي يضيفها المستخدمون. الأسعار تُجمع من متاجر تسمح بالقراءة الآلية فقط.'
                  : 'This section holds user offers. Prices are collected only from stores that allow automated reading.'}
              </p>
            </div>
          ) : (
            <div className="space-y-1.5">
              {prods.map((g) => {
                const best = g.cheapest
                const cur = currencyOf(countryOfStore(best.store), ar)
                return (
                  <Link key={g.key} to={`/prices/${country}/${g.category_key}/${g.key}`} className="group flex items-center gap-2.5 rounded-2xl surface border app-line p-2.5 hover:border-primary/40 transition-colors">
                    {g.image ? (
                      <img src={g.image} alt="" className="w-11 h-11 rounded-xl object-contain bg-white shrink-0" loading="lazy" />
                    ) : (
                      <span className="w-11 h-11 rounded-xl surface-2 shrink-0" />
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
                      <Store className="w-3 h-3" />{g.items.length}
                    </span>
                  </Link>
                )
              })}
            </div>
          )}
        </div>

        {userItems.length === 0 && !loading && (
          <p className="app-muted text-[11px] font-bold text-center mt-4">
            {ar ? 'لا عروض مستخدمين في هذا القسم بعد — أول عرض تضيفه يظهر هنا.' : 'No user offers here yet — the first one you add appears here.'}
          </p>
        )}
      </div>
    </div>
  )
}
