import { useEffect, useMemo, useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { Search, MapPin, PackagePlus, TrendingDown, Wrench, ChevronLeft, Clock } from 'lucide-react'
import { useLiveShared } from '../lib/useLive'
import { useApp } from '../hooks/useApp'
import { CATEGORIES } from '../i18n'
import { fetchPrices, groupRows, countryOfStore } from '../lib/market'
import { SECTION_PRICE_MAP, SECTION_GROUPS } from '../lib/sections'
import { CLOTHING_ITEMS } from '../lib/clothing'
import { SOON_ITEMS } from '../lib/soon'
import CategoryIcon from '../components/CategoryIcon'
import HomeProducts from '../components/HomeProducts'

export default function Home() {
  const { settings, t, lang } = useApp()
  const navigate = useNavigate()
  const ar = lang === 'ar'
  const country = settings.country || 'EG'
  const { data: listings } = useLiveShared('listings', { order: '-createdAt', limit: 200 })
  const [groups, setGroups] = useState([])
  const [q, setQ] = useState('')

  useEffect(() => {
    let alive = true
    fetchPrices()
      .then((rows) => alive && setGroups(groupRows(rows.filter((r) => countryOfStore(r.store) === country))))
      .catch(() => alive && setGroups([]))
    return () => { alive = false }
  }, [country])

  const counts = useMemo(() => {
    const out = {}
    for (const c of CATEGORIES) {
      const offers = (listings || []).filter(
        (l) => l.category === c.id && l.status !== 'sold' && (!l.country || l.country === country)).length
      const allowed = SECTION_PRICE_MAP[c.id] || []
      const prods = allowed.length ? groups.filter((g) => allowed.includes(g.category_key)).length : 0
      out[c.id] = { offers, prods: c.id === 'clothing' ? CLOTHING_ITEMS.length : prods, items: c.id === 'clothing' }
    }
    return out
  }, [listings, groups, country])

  const byId = Object.fromEntries(CATEGORIES.map((c) => [c.id, c]))
  const searching = q.trim().length > 0

  return (
    <div className="h-full overflow-y-auto">
      <div className="max-w-5xl mx-auto w-full px-4 md:px-8 pt-4 pb-28 md:pb-10">

        <div className="rise hero-grad rounded-3xl p-5 text-white shadow-lg mb-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-white/80 text-sm">{t('greeting')} 👋</p>
            <h1 className="font-display text-xl md:text-2xl font-extrabold">{settings.name || t('appName')}</h1>
            <p className="text-white/85 text-xs mt-0.5 flex items-center gap-1">
              <MapPin className="w-3 h-3" />
              {settings.radiusKm === 0 ? t('wholeCountry') : t('withinKm', { km: settings.radiusKm })}{settings.city ? ` · ${settings.city}` : ''}
            </p>
          </div>
          <div className="text-4xl shrink-0">🛍️</div>
        </div>

        <div className="relative mb-4">
          <Search className="absolute w-4 h-4 app-muted top-1/2 -translate-y-1/2 start-3.5" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t('searchPlaceholder')}
            className="w-full surface border app-line rounded-2xl ps-10 pe-4 py-3 text-sm app-text outline-none focus:border-primary transition-colors"
          />
        </div>

        {searching ? (
          <HomeProducts cat="all" query={q} listings={listings} />
        ) : (
          <>
            {/* quick actions */}
            <div className="grid grid-cols-3 gap-2.5 mb-5">
              {[
                { to: '/prices', icon: TrendingDown, label: ar ? 'مقارنة الأسعار' : 'Price compare', grad: 'linear-gradient(135deg,#059669,#0d9488)' },
                { to: '/workers', icon: Wrench, label: ar ? 'فنيين وصيانة' : 'Workers', grad: 'linear-gradient(135deg,#3b82f6,#06b6d4)' },
                { to: '/add', icon: PackagePlus, label: ar ? 'أضف عرضًا' : 'Add offer', grad: 'linear-gradient(135deg,#f59e0b,#f97316)' },
              ].map((a) => (
                <Link key={a.to} to={a.to} className="flex flex-col items-center gap-1.5 rounded-2xl surface border app-line p-3 active:scale-95 transition-transform">
                  <span className="w-11 h-11 rounded-2xl flex items-center justify-center text-white shadow-sm" style={{ background: a.grad }}>
                    <a.icon className="w-5 h-5" strokeWidth={1.9} />
                  </span>
                  <span className="text-[11px] font-extrabold app-text text-center leading-tight">{a.label}</span>
                </Link>
              ))}
            </div>

            <Link to="/soon" className="mb-5 flex items-center gap-3 rounded-3xl surface border app-line p-3 active:scale-[0.99] transition-transform">
              <span className="w-12 h-12 rounded-2xl flex items-center justify-center text-white shadow-sm shrink-0" style={{ background: 'linear-gradient(135deg,#8b5cf6,#6366f1)' }}>
                <Clock className="w-6 h-6" strokeWidth={1.9} />
              </span>
              <span className="flex-1 min-w-0">
                <span className="block font-extrabold app-text text-[13px]">{ar ? 'قريباً' : 'Coming soon'}</span>
                <span className="block text-[11px] app-muted font-bold">{SOON_ITEMS.length} {ar ? 'تشكيلات قادمة' : 'upcoming collections'}</span>
              </span>
              <ChevronLeft className="w-4 h-4 app-muted shrink-0 ltr:rotate-180" />
            </Link>

            {SECTION_GROUPS.map((g) => (
              <section key={g.id} className="mb-5">
                <h2 className="font-display font-extrabold app-text text-sm mb-2 px-1">{ar ? g.ar : g.en}</h2>
                <div className="rounded-3xl surface border app-line divide-y app-line overflow-hidden">
                  {g.ids.map((id) => {
                    const c = byId[id]
                    if (!c) return null
                    const n = counts[id] || { offers: 0, prods: 0 }
                    return (
                      <button
                        key={id}
                        onClick={() => navigate(`/section/${id}`)}
                        className="w-full flex items-center gap-3 p-3 text-start hover:bg-primary/5 active:bg-primary/10 transition-colors"
                      >
                        <CategoryIcon id={id} className="w-12 h-12" iconSize="w-6 h-6" />
                        <span className="flex-1 min-w-0">
                          <span className="block font-extrabold app-text text-[13px] truncate">{ar ? c.ar : c.en}</span>
                          <span className="block text-[11px] app-muted font-bold truncate">
                            {n.offers} {ar ? 'عرض' : 'offers'}{n.items ? ` · ${n.prods} ${ar ? 'قطعة' : 'items'}` : (SECTION_PRICE_MAP[id] || []).length ? ` · ${n.prods} ${ar ? 'منتج بسعر' : 'priced'}` : ''}
                          </span>
                        </span>
                        <ChevronLeft className="w-4 h-4 app-muted shrink-0 rtl:rotate-0 ltr:rotate-180" />
                      </button>
                    )
                  })}
                </div>
              </section>
            ))}
          </>
        )}
      </div>
    </div>
  )
}
