import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { X, Plus, Sparkles, MapPin, Camera } from 'lucide-react'
import { storage } from '../lib/storage'
import { db } from '../lib/db'
import { ai } from '../lib/ai'
import { maps } from '../lib/maps'
import { useApp } from '../hooks/useApp'
import { CATEGORIES, countryOf } from '../i18n'
import SmartImage from '../components/SmartImage'
import CategoryIcon from '../components/CategoryIcon'

const MAX_PHOTOS = 6

export default function AddListing() {
  const { settings, update, t, lang, userId } = useApp()
  const navigate = useNavigate()
  const country = countryOf(settings.country)

  const [title, setTitle] = useState('')
  const [category, setCategory] = useState('')
  const [price, setPrice] = useState('')
  const [quantity, setQuantity] = useState('')
  const [description, setDescription] = useState('')
  const [expiryDate, setExpiryDate] = useState('')
  const [city, setCity] = useState(settings.city || settings.location?.city || '')
  const [photos, setPhotos] = useState([]) // [{ url }]
  const [uploading, setUploading] = useState(false)
  const [locBusy, setLocBusy] = useState(false)
  const [aiBusy, setAiBusy] = useState(false)
  const [publishing, setPublishing] = useState(false)
  const [error, setError] = useState('')
  const fileRef = useRef(null)

  const pickPhotos = async (files) => {
    const list = Array.from(files || []).slice(0, MAX_PHOTOS - photos.length)
    if (!list.length) return
    setUploading(true)
    try {
      for (const f of list) {
        const { url } = await storage.upload(f, f.name || `photo-${Date.now()}.jpg`)
        setPhotos(p => [...p, { url }])
      }
    } catch {
      setError(t('errorGeneric'))
    }
    setUploading(false)
  }

  const detectLocation = async () => {
    setLocBusy(true)
    try {
      const pos = await maps.getCurrentLocation()
      let placeCity = ''
      try {
        const place = await maps.reverseGeocode(pos.lat, pos.lng)
        placeCity = place?.address || ''
      } catch { /* optional */ }
      update({ location: { lat: pos.lat, lng: pos.lng, city: placeCity } })
      if (placeCity && !city) setCity(placeCity)
    } catch {
      setError(t('locationDenied'))
    }
    setLocBusy(false)
  }

  const suggestWithAI = async () => {
    if (!title.trim() || aiBusy) return
    setAiBusy(true)
    setError('')
    try {
      const catName = category ? CATEGORIES.find(c => c.id === category)?.[lang] : ''
      const outLang = lang === 'ar' ? 'Arabic (العربية الفصحى, well-proofed)' : 'English'
      const { json } = await ai.run(
        `You are writing a marketplace listing description for a surplus/clearance product.\n` +
        `Product name: "${title.trim()}"\nCategory: "${catName || 'general'}"\nQuantity: "${quantity.trim() || 'not specified'}"\nExpiry date: "${expiryDate || 'not specified'}"\n` +
        `Write an attractive, honest, well-proofed description in ${outLang} (90-160 words) covering: what the product is, its features and uses, condition (surplus stock / near-expiry if applicable), and a call to action for buyers looking for a fair price. ` +
        `Also suggest a fair quick-sale price as a number only (in ${country.currency}) if you can estimate one, else null.\n` +
        `Return JSON: { "description": string, "suggestedPrice": number|null }`,
        { json: true }
      )
      if (json?.description) setDescription(json.description)
      if (json?.suggestedPrice && !price) setPrice(String(json.suggestedPrice))
    } catch {
      setError(t('errorGeneric'))
    }
    setAiBusy(false)
  }

  const publish = async () => {
    setError('')
    if (!title.trim() || !category || !price || !description.trim()) {
      setError(t('fillRequired'))
      return
    }
    setPublishing(true)
    try {
      const loc = settings.location
      await db.insertShared('listings', {
        title: title.trim(),
        category,
        price: Number(price) || 0,
        quantity: quantity.trim(),
        description: description.trim(),
        expiryDate: expiryDate || '',
        photos: photos.map(p => p.url),
        country: settings.country,
        city: city.trim() || loc?.city || '',
        lat: loc?.lat ?? null,
        lng: loc?.lng ?? null,
        sellerId: userId,
        sellerName: settings.name,
        phone: settings.phone || '',
        status: 'active',
      })
      navigate('/', { replace: true })
    } catch {
      setError(t('errorGeneric'))
      setPublishing(false)
    }
  }

  const inputCls = 'w-full surface border app-line rounded-xl px-4 py-3 text-sm app-text outline-none focus:border-primary transition-colors'
  const labelCls = 'font-bold app-text text-sm mb-1.5 block'

  return (
    <div className="h-full overflow-y-auto">
      <div className="max-w-2xl mx-auto w-full px-4 md:px-8 pt-5 pb-32 md:pb-12">

        <div className="rise mb-5">
          <h1 className="font-display text-2xl font-extrabold app-text">📦 {t('addTitle')}</h1>
          <p className="app-muted text-sm mt-1">{t('addSubtitle')}</p>
        </div>

        {/* photos */}
        <div className="surface rounded-2xl border app-line p-4 mb-4 rise" style={{ animationDelay: '50ms' }}>
          <label className={labelCls}>📷 {t('photosLabel')}</label>
          <p className="app-muted text-[11px] mb-3">{t('photosHint')}</p>
          <div className="grid grid-cols-3 gap-2">
            {photos.map((p, i) => (
              <div key={p.url} className="relative rounded-xl overflow-hidden">
                <SmartImage src={p.url} className="h-24 w-full rounded-xl" />
                {i === 0 && <span className="absolute bottom-1 start-1 bg-primary text-white text-[9px] font-bold px-1.5 py-0.5 rounded-full">★</span>}
                <button onClick={() => setPhotos(ps => ps.filter((_, j) => j !== i))} className="absolute top-1 end-1 w-6 h-6 rounded-full bg-black/60 text-white flex items-center justify-center">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
            {photos.length < MAX_PHOTOS && (
              <button
                onClick={() => fileRef.current?.click()}
                disabled={uploading}
                className="h-24 rounded-xl border-2 border-dashed app-line flex flex-col items-center justify-center gap-1 app-muted hover:border-primary hover:text-primary transition-colors"
              >
                {uploading ? <div className="w-5 h-5 rounded-full border-2 border-primary border-t-transparent animate-spin" /> : <><Camera className="w-6 h-6" /><Plus className="w-4 h-4" /></>}
                <span className="text-[10px] font-bold">{uploading ? t('uploading') : ''}</span>
              </button>
            )}
          </div>
          <input ref={fileRef} type="file" accept="image/*" multiple className="hidden" onChange={e => { pickPhotos(e.target.files); e.target.value = '' }} />
        </div>

        {/* basics */}
        <div className="surface rounded-2xl border app-line p-4 mb-4 space-y-4 rise" style={{ animationDelay: '100ms' }}>
          <div>
            <label className={labelCls}>{t('productTitle')}</label>
            <input value={title} onChange={e => setTitle(e.target.value)} placeholder={t('productTitlePh')} className={inputCls} />
          </div>

          <div>
            <label className={labelCls}>{t('chooseCategory')}</label>
            <div className="grid grid-cols-3 gap-2">
              {CATEGORIES.map(c => (
                <button
                  key={c.id}
                  onClick={() => setCategory(c.id)}
                  className={`flex flex-col items-center gap-2 rounded-xl border-2 p-2.5 transition-all ${category === c.id ? 'border-primary bg-primary/10 shadow-md' : 'app-line surface hover:border-primary/40'}`}
                >
                  <CategoryIcon id={c.id} className="w-10 h-10 rounded-xl" iconSize="w-5 h-5" />
                  <span className={`text-[10px] font-bold leading-tight text-center line-clamp-2 ${category === c.id ? 'text-primary' : 'app-text'}`}>
                    {lang === 'ar' ? c.ar : c.en}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>{t('price')} ({lang === 'ar' ? country.symbolAr : country.symbolEn})</label>
              <input value={price} onChange={e => setPrice(e.target.value.replace(/[^\d.]/g, ''))} inputMode="decimal" placeholder="0" dir="ltr" className={`${inputCls} text-start font-bold`} />
              <p className="app-muted text-[10px] mt-1">{t('priceHint')}</p>
            </div>
            <div>
              <label className={labelCls}>{t('qtyLabel')}</label>
              <input value={quantity} onChange={e => setQuantity(e.target.value)} placeholder={t('qtyPh')} className={inputCls} />
            </div>
          </div>
        </div>

        {/* description + AI */}
        <div className="surface rounded-2xl border app-line p-4 mb-4 rise" style={{ animationDelay: '150ms' }}>
          <div className="flex items-center justify-between mb-1.5 gap-2">
            <label className={labelCls}>📝 {t('descLabel')}</label>
            <button
              onClick={suggestWithAI}
              disabled={aiBusy || !title.trim()}
              className="shrink-0 text-[11px] font-bold text-secondary bg-secondary/10 border border-secondary/30 rounded-full px-3 py-1.5 flex items-center gap-1 disabled:opacity-40 active:scale-95 transition-transform"
            >
              {aiBusy ? <div className="w-3.5 h-3.5 rounded-full border-2 border-secondary border-t-transparent animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
              {aiBusy ? t('aiThinking') : t('aiSuggest')}
            </button>
          </div>
          <textarea value={description} onChange={e => setDescription(e.target.value)} placeholder={t('descPh')} rows={5} className={`${inputCls} resize-none leading-relaxed`} />
        </div>

        {/* expiry + location */}
        <div className="surface rounded-2xl border app-line p-4 mb-4 space-y-4 rise" style={{ animationDelay: '200ms' }}>
          <div>
            <label className={labelCls}>⏳ {t('expiryLabel')}</label>
            <input type="date" value={expiryDate} onChange={e => setExpiryDate(e.target.value)} className={`${inputCls} max-w-xs`} />
          </div>
          <div>
            <label className={labelCls}>📍 {t('cityLabel')}</label>
            <div className="flex gap-2">
              <input value={city} onChange={e => setCity(e.target.value)} placeholder={t('cityPh')} className={inputCls} />
              <button
                onClick={detectLocation}
                disabled={locBusy}
                className="shrink-0 rounded-xl px-4 bg-primary/10 text-primary border border-primary/30 font-bold text-xs flex items-center gap-1.5 disabled:opacity-40"
              >
                {locBusy ? <div className="w-4 h-4 rounded-full border-2 border-primary border-t-transparent animate-spin" /> : <MapPin className="w-4 h-4" />}
                {locBusy ? t('locating') : t('useMyLocation')}
              </button>
            </div>
          </div>
        </div>

        {error && <p className="text-red-500 text-sm font-bold text-center mb-3">{error}</p>}
      </div>

      {/* publish bar */}
      <div className="fixed bottom-0 inset-x-0 z-20 surface border-t app-line px-4 py-3 pb-[calc(env(safe-area-inset-bottom,0px)+0.75rem)]">
        <div className="max-w-2xl mx-auto">
          <button
            onClick={publish}
            disabled={publishing || uploading}
            className="w-full hero-grad text-white rounded-2xl py-4 font-display text-lg font-extrabold shadow-lg flex items-center justify-center gap-2 active:scale-[0.98] transition-transform disabled:opacity-50"
          >
            {publishing ? <div className="w-5 h-5 rounded-full border-2 border-white border-t-transparent animate-spin" /> : '🚀'}
            {publishing ? t('publishing') : t('publish')}
          </button>
        </div>
      </div>
    </div>
  )
}
