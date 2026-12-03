import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, MapPin, PackagePlus, LayoutGrid } from 'lucide-react'
import { useLiveShared } from '../lib/useLive'
import { useApp } from '../hooks/useApp'
import { CATEGORIES } from '../i18n'
import { maps } from '../lib/maps'
import ListingCard from '../components/ListingCard'
import CategoryIcon from '../components/CategoryIcon'
import HomeProducts from '../components/HomeProducts'

export default function Home() {
  const { settings, t, lang } = useApp()
  const navigate = useNavigate()
  const { data: listings, loading } = useLiveShared('listings', { order: '-createdAt', limit: 200 })

  const [cat, setCat] = useState('all')
  const [q, setQ] = useState('')
  const [nearbyOnly, setNearbyOnly] = useState(false)
  const [showMenu, setShowMenu] = useState(true)

  const userLoc = settings.location

  const items = useMemo(() => {
    let rows = (listings || []).filter(l => l.status !== 'sold' && (!l.country || l.country === settings.country))
    if (cat !== 'all') rows = rows.filter(l => l.category === cat)
    if (q.trim()) {
      const s = q.trim().toLowerCase()
      rows = rows.filter(l =>
        (l.title || '').toLowerCase().includes(s) ||
        (l.description || '').toLowerCase().includes(s) ||
        (l.city || '').toLowerCase().includes(s))
    }
    if (nearbyOnly && userLoc) {
      const r = settings.radiusKm
      rows = rows
        .map(l => {
          const d = (l.lat != null && l.lng != null) ? maps.distance(userLoc.lat, userLoc.lng, l.lat, l.lng) / 1000 : null
          return { ...l, _dist: d }
        })
        .filter(l => r === 0 ? true : (l._dist != null && l._dist <= r))
      rows.sort((a, b) => (a._dist ?? 1e9) - (b._dist ?? 1e9))
      return rows
    }
    if (userLoc) rows = rows.map(l => ({
      ...l,
      _dist: (l.lat != null && l.lng != null) ? maps.distance(userLoc.lat, userLoc.lng, l.lat, l.lng) / 1000 : null,
    }))
    return rows
  }, [listings, cat, q, nearbyOnly, userLoc, settings.country, settings.radiusKm])

  return (
    <div className="h-full overflow-y-auto">
      <div className="max-w-6xl mx-auto w-full px-4 md:px-8 pt-4 pb-28 md:pb-10">

        {/* greeting strip */}
        <div className="rise hero-grad rounded-3xl p-5 md:p-6 text-white shadow-lg mb-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-white/80 text-sm">{t('greeting')} 👋</p>
            <h1 className="font-display text-xl md:text-2xl font-extrabold">{settings.name || t('appName')}</h1>
            <p className="text-white/85 text-xs mt-0.5 flex items-center gap-1">
              <MapPin className="w-3 h-3" />
              {settings.radiusKm === 0 ? t('wholeCountry') : t('withinKm', { km: settings.radiusKm })}{settings.city ? ` · ${settings.city}` : ''}
            </p>
          </div>
          <div className="text-4xl md:text-5xl shrink-0">🛍️</div>
        </div>

        {/* search */}
        <div className="rise relative mb-4" style={{ animationDelay: '60ms' }}>
          <Search className="absolute w-4 h-4 app-muted top-1/2 -translate-y-1/2 start-3.5" />
          <input
            value={q}
            onChange={e => setQ(e.target.value)}
            placeholder={t('searchPlaceholder')}
            className="w-full surface border app-line rounded-2xl ps-10 pe-4 py-3 text-sm app-text outline-none focus:border-primary transition-colors"
          />
        </div>

        {/* categories menu */}
        <div className="rise mb-2" style={{ animationDelay: '120ms' }}>
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-display font-extrabold app-text flex items-center gap-2">
              <LayoutGrid className="w-5 h-5 text-primary" /> {t('categoriesTitle')}
            </h2>
            <button
              onClick={() => setShowMenu(v => !v)}
              className="app-muted text-xs font-bold flex items-center gap-1 hover:text-primary transition-colors"
            >
              {showMenu ? '▲' : '▼'}
            </button>
          </div>

          {showMenu && (
            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-2.5">
              {/* all */}
              <button
                onClick={() => setCat('all')}
                className={`group flex flex-col items-center gap-2 rounded-3xl p-3 border transition-all duration-200 ${cat === 'all' ? 'border-primary bg-primary/10 shadow-lg shadow-primary/10 ring-1 ring-primary/30' : 'surface app-line hover:border-primary/40 hover:-translate-y-1 hover:shadow-lg hover:shadow-black/5'}`}
              >
                <span
                  className="w-14 h-14 shrink-0 rounded-2xl flex items-center justify-center text-white shadow-md transition-transform duration-200 group-hover:scale-105"
                  style={{ background: 'linear-gradient(135deg, rgb(var(--hero-a)), rgb(var(--hero-b)))' }}
                >
                  <PackagePlus className="w-6 h-6" strokeWidth={1.9} />
                </span>
                <span className={`text-[11px] leading-tight text-center line-clamp-2 ${cat === 'all' ? 'font-extrabold text-primary' : 'font-bold app-text'}`}>
                  {t('allListings')}
                </span>
              </button>

              {CATEGORIES.map(c => (
                <button
                  key={c.id}
                  onClick={() => setCat(c.id)}
                  className={`group flex flex-col items-center gap-2 rounded-3xl p-3 border transition-all duration-200 ${cat === c.id ? 'border-primary bg-primary/10 shadow-lg shadow-primary/10 ring-1 ring-primary/30' : 'surface app-line hover:border-primary/40 hover:-translate-y-1 hover:shadow-lg hover:shadow-black/5'}`}
                >
                  <CategoryIcon id={c.id} className="w-14 h-14 rounded-2xl shadow-md transition-transform duration-200 group-hover:scale-105" iconSize="w-7 h-7" />
                  <span className={`text-[11px] leading-tight text-center line-clamp-2 ${cat === c.id ? 'font-extrabold text-primary' : 'font-bold app-text'}`}>
                    {lang === 'ar' ? c.ar : c.en}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        <HomeProducts cat={cat} query={q} listings={listings} />

        {/* offers header + nearby toggle */}
        <div className="flex items-center justify-between mb-3 mt-6 rise" style={{ animationDelay: '180ms' }}>
          <h2 className="font-display font-extrabold app-text flex items-center gap-1">
            {t('offersTitle')} <span className="text-primary text-sm ms-1">({items.length})</span>
          </h2>
          <button
            onClick={() => setNearbyOnly(v => !v)}
            disabled={!userLoc}
            className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-bold border transition-all ${nearbyOnly ? 'bg-secondary text-black border-secondary shadow' : 'surface app-line app-muted border-dashed'} ${!userLoc ? 'opacity-50' : ''}`}
          >
            <MapPin className="w-3.5 h-3.5" />
            {nearbyOnly && userLoc ? t('withinKm', { km: settings.radiusKm }) : t('nearby')}
          </button>
        </div>

        {/* grid */}
        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="surface rounded-2xl border app-line h-56 animate-pulse" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center gap-3 pop">
            <div className="text-6xl">{(q || cat !== 'all') ? '🔍' : '📦'}</div>
            <h3 className="font-display font-extrabold text-lg app-text">
              {(q || cat !== 'all' || nearbyOnly) ? t('noMatch') : t('noListings')}
            </h3>
            {!q && cat === 'all' && !nearbyOnly && (
              <>
                <p className="app-muted text-sm max-w-xs">{t('noListingsHint')}</p>
                <button onClick={() => navigate('/add')} className="mt-2 hero-grad text-white font-bold rounded-2xl px-6 py-3 flex items-center gap-2 shadow-lg active:scale-95 transition-transform">
                  <PackagePlus className="w-5 h-5" /> {t('tabAdd')}
                </button>
              </>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
            {items.map((l, i) => (
              <ListingCard
                key={l.id}
                listing={l}
                t={t}
                lang={lang}
                countryCode={l.country || settings.country}
                distanceKm={l._dist != null ? Math.round(l._dist) : null}
                index={i}
                onClick={() => navigate(`/listing/${l.id}`)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
