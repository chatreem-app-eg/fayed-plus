import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Moon, Sun, MapPin, Check, Info, Pencil } from 'lucide-react'
import { useLiveShared } from '../lib/useLive'
import { maps } from '../lib/maps'
import { db } from '../lib/db'
import { useApp } from '../hooks/useApp'
import { COUNTRIES, RADII, countryOf, radiusLabel, formatPrice } from '../i18n'
import SmartImage from '../components/SmartImage'

export default function Profile() {
  const { settings, update, t, lang, userId } = useApp()
  const navigate = useNavigate()
  const country = countryOf(settings.country)
  const { data: myListings } = useLiveShared('listings', { filters: { sellerId: userId }, order: '-createdAt', limit: 100 })

  const [name, setName] = useState(settings.name)
  const [phone, setPhone] = useState(settings.phone || '')
  const [saved, setSaved] = useState(false)
  const [locBusy, setLocBusy] = useState(false)
  const [showCountries, setShowCountries] = useState(false)
  const [showRadius, setShowRadius] = useState(false)

  const saveInfo = () => {
    update({ name: name.trim() || settings.name, phone: phone.trim() })
    setSaved(true)
    setTimeout(() => setSaved(false), 1600)
  }

  const refreshLocation = async () => {
    setLocBusy(true)
    try {
      const pos = await maps.getCurrentLocation()
      let city = ''
      try {
        const place = await maps.reverseGeocode(pos.lat, pos.lng)
        city = place?.address || ''
      } catch { /* optional */ }
      update({ location: { lat: pos.lat, lng: pos.lng, city }, ...(city ? { city } : {}) })
    } catch {
      alert(t('locationDenied'))
    }
    setLocBusy(false)
  }

  const toggleSold = async (l) => {
    try { await db.updateShared('listings', l.id, { status: l.status === 'sold' ? 'active' : 'sold' }) }
    catch { alert(t('errorGeneric')) }
  }

  const sectionCls = 'surface rounded-2xl border app-line p-4'
  const rowCls = 'flex items-center justify-between gap-3 py-3 border-b app-line last:border-b-0'

  return (
    <div className="h-full overflow-y-auto">
      <div className="max-w-3xl mx-auto w-full px-4 md:px-8 pt-5 pb-28 md:pb-10">

        {/* identity card */}
        <div className="rise hero-grad rounded-3xl p-5 text-white shadow-lg flex items-center gap-4 mb-4">
          <div className="w-16 h-16 rounded-full bg-white/20 backdrop-blur flex items-center justify-center font-display text-3xl font-extrabold shrink-0">
            {(settings.name || '؟')[0]}
          </div>
          <div className="min-w-0">
            <h1 className="font-display text-xl font-extrabold line-clamp-1">{settings.name}</h1>
            <p className="text-white/80 text-xs mt-0.5 flex items-center gap-1.5">
              {country.flag} {lang === 'ar' ? country.ar : country.en} · {lang === 'ar' ? country.symbolAr : country.symbolEn}
            </p>
            <p className="text-white/70 text-[11px] mt-0.5">{t('memberSince')} {new Date(settings.joinedAt).toLocaleDateString(lang === 'ar' ? 'ar' : 'en', { month: 'long', year: 'numeric' })}</p>
          </div>
        </div>

        {/* my info */}
        <div className={`${sectionCls} mb-4 rise`} style={{ animationDelay: '60ms' }}>
          <h2 className="font-display font-extrabold app-text mb-2 flex items-center gap-2">👤 {t('myInfo')}</h2>
          <label className="app-muted text-xs font-bold block mt-2">{t('editName')}</label>
          <input value={name} onChange={e => setName(e.target.value)} className="w-full surface-2 rounded-xl px-4 py-2.5 text-sm font-bold app-text outline-none focus:ring-2 focus:ring-primary/40 mt-1" />
          <label className="app-muted text-xs font-bold block mt-3">{t('editPhone')}</label>
          <input value={phone} onChange={e => setPhone(e.target.value)} type="tel" dir="ltr" placeholder="+20 ..." className="w-full surface-2 rounded-xl px-4 py-2.5 text-sm app-text outline-none focus:ring-2 focus:ring-primary/40 mt-1 text-start" />
          <button onClick={saveInfo} className="mt-3 w-full rounded-xl py-2.5 font-bold text-sm bg-primary text-white flex items-center justify-center gap-2 active:scale-[0.98] transition-transform">
            {saved ? <><Check className="w-4 h-4" /> {t('savedOk')}</> : <><Pencil className="w-4 h-4" /> {t('save')}</>}
          </button>
        </div>

        {/* preferences */}
        <div className={`${sectionCls} mb-4 rise`} style={{ animationDelay: '110ms' }}>
          <h2 className="font-display font-extrabold app-text mb-1">⚙️ {t('preferences')}</h2>

          <div className={rowCls}>
            <span className="font-bold app-text text-sm">🌐 {t('language')}</span>
            <div className="flex rounded-xl overflow-hidden border app-line">
              {[{ c: 'ar', l: 'العربية' }, { c: 'en', l: 'EN' }].map(o => (
                <button key={o.c} onClick={() => update({ lang: o.c })} className={`px-4 py-2 text-xs font-bold transition-colors ${settings.lang === o.c ? 'bg-primary text-white' : 'app-muted surface'}`}>
                  {o.l}
                </button>
              ))}
            </div>
          </div>

          <div className={rowCls}>
            <span className="font-bold app-text text-sm">🎨 {t('theme')}</span>
            <div className="flex rounded-xl overflow-hidden border app-line">
              <button onClick={() => update({ theme: 'day' })} className={`px-4 py-2 text-xs font-bold flex items-center gap-1 transition-colors ${settings.theme === 'day' ? 'bg-secondary text-black' : 'app-muted surface'}`}>
                <Sun className="w-3.5 h-3.5" /> {t('themeDay')}
              </button>
              <button onClick={() => update({ theme: 'night' })} className={`px-4 py-2 text-xs font-bold flex items-center gap-1 transition-colors ${settings.theme === 'night' ? 'bg-primary text-white' : 'app-muted surface'}`}>
                <Moon className="w-3.5 h-3.5" /> {t('themeNight')}
              </button>
            </div>
          </div>

          <div className={rowCls}>
            <span className="font-bold app-text text-sm">🏳️ {t('country')}</span>
            <button onClick={() => { setShowCountries(v => !v); setShowRadius(false) }} className="text-sm font-bold text-primary flex items-center gap-1.5">
              {country.flag} {lang === 'ar' ? country.ar : country.en} <span className="app-muted text-xs">{showCountries ? '▲' : '▼'}</span>
            </button>
          </div>
          {showCountries && (
            <div className="grid grid-cols-2 gap-2 pb-3 pop">
              {COUNTRIES.map(c => (
                <button key={c.code} onClick={() => { update({ country: c.code }); setShowCountries(false) }} className={`rounded-xl border-2 px-3 py-2 text-xs font-bold flex items-center gap-2 transition-all ${settings.country === c.code ? 'border-primary bg-primary/10 text-primary' : 'app-line app-text'}`}>
                  <span className="text-lg">{c.flag}</span> {lang === 'ar' ? c.ar : c.en}
                  <span className="app-muted text-[10px] ms-auto">{lang === 'ar' ? c.symbolAr : c.symbolEn}</span>
                </button>
              ))}
            </div>
          )}

          <div className={rowCls}>
            <span className="font-bold app-text text-sm">📍 {t('radius')}</span>
            <button onClick={() => { setShowRadius(v => !v); setShowCountries(false) }} className="text-sm font-bold text-primary flex items-center gap-1.5">
              {radiusLabel(settings.radiusKm, t)} <span className="app-muted text-xs">{showRadius ? '▲' : '▼'}</span>
            </button>
          </div>
          {showRadius && (
            <div className="grid grid-cols-3 gap-2 pb-3 pop">
              {RADII.map(r => (
                <button key={r.km} onClick={() => { update({ radiusKm: r.km }); setShowRadius(false) }} className={`rounded-xl border-2 py-2 text-xs font-bold transition-all ${settings.radiusKm === r.km ? 'border-primary bg-primary/10 text-primary' : 'app-line app-text'}`}>
                  {radiusLabel(r.km, t)}
                </button>
              ))}
            </div>
          )}

          <div className={`${rowCls} flex-col items-stretch gap-2`}>
            <div className="flex items-center justify-between">
              <span className="font-bold app-text text-sm">🗺️ {t('myLocation')}</span>
              <button onClick={refreshLocation} disabled={locBusy} className="text-xs font-bold text-primary flex items-center gap-1.5 disabled:opacity-50">
                {locBusy ? <div className="w-3.5 h-3.5 rounded-full border-2 border-primary border-t-transparent animate-spin" /> : <MapPin className="w-3.5 h-3.5" />}
                {t('refreshLocation')}
              </button>
            </div>
            <p className="app-muted text-xs line-clamp-1">
              {settings.location ? (settings.location.city || `✓ ${settings.location.lat.toFixed(2)}, ${settings.location.lng.toFixed(2)}`) : t('noLocation')}
            </p>
          </div>
        </div>

        {/* my listings */}
        <div className={`${sectionCls} mb-4 rise`} style={{ animationDelay: '160ms' }}>
          <h2 className="font-display font-extrabold app-text mb-3">📦 {t('myListings')} ({(myListings || []).length})</h2>
          {(myListings || []).length === 0 ? (
            <div className="text-center py-6">
              <p className="app-muted text-sm mb-3">{t('noMyListings')}</p>
              <button onClick={() => navigate('/add')} className="hero-grad text-white font-bold rounded-xl px-5 py-2.5 text-sm shadow active:scale-95 transition-transform">
                {t('tabAdd')}
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              {(myListings || []).map(l => (
                <div key={l.id} className="surface-2 rounded-xl p-2.5 flex items-center gap-2.5">
                  <button onClick={() => navigate(`/listing/${l.id}`)} className="flex items-center gap-2.5 flex-1 min-w-0 text-start">
                    <SmartImage src={l.photos?.[0]} label="" className="w-11 h-11 rounded-lg shrink-0" />
                    <span className="flex-1 min-w-0">
                      <span className="block app-text text-xs font-bold line-clamp-1">{l.title}</span>
                      <span className="block text-primary text-xs font-extrabold">{formatPrice(l.price, l.country, lang)}</span>
                      {l.status === 'sold' && <span className="inline-block mt-0.5 bg-secondary/20 text-secondary text-[9px] font-bold px-1.5 py-0.5 rounded-full">{t('sold')}</span>}
                    </span>
                  </button>
                  <button onClick={() => toggleSold(l)} className={`shrink-0 rounded-lg px-2.5 py-1.5 text-[10px] font-bold border transition-colors ${l.status === 'sold' ? 'app-line app-muted' : 'border-primary/30 bg-primary/10 text-primary'}`}>
                    {l.status === 'sold' ? t('unmarkSold') : t('markSold')}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* about */}
        <div className={`${sectionCls} rise`} style={{ animationDelay: '210ms' }}>
          <h2 className="font-display font-extrabold app-text mb-2 flex items-center gap-2"><Info className="w-4 h-4 text-primary" /> {t('about')}</h2>
          <p className="app-muted text-xs leading-relaxed">{t('aboutText')}</p>
          <p className="text-secondary font-display font-extrabold text-sm mt-3 text-center">{t('appName')} | {t('appNameEn')} — {t('tagline')}</p>
        </div>
      </div>
    </div>
  )
}
