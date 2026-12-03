import { useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, MessageCircle, Share2, CalendarClock, Package, Tag, MapPin, Trash2, CheckCircle2, Store } from 'lucide-react'
import { useLiveShared } from '../lib/useLive'
import { db } from '../lib/db'
import { useApp } from '../hooks/useApp'
import { formatPrice, categoryOf } from '../i18n'
import { maps } from '../lib/maps'
import SmartImage from '../components/SmartImage'
import CategoryIcon from '../components/CategoryIcon'
import { expiryState } from '../components/ListingCard'

const APP_URL = import.meta.env.VITE_APP_URL || window.location.origin

export default function ListingDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { settings, t, lang, userId } = useApp()
  const { data: listings } = useLiveShared('listings', { order: '-createdAt', limit: 200 })
  const listing = useMemo(() => (listings || []).find(l => l.id === id), [listings, id])

  const [imgIdx, setImgIdx] = useState(0)
  const [busy, setBusy] = useState(false)
  const [confirmingDelete, setConfirmingDelete] = useState(false)

  const isRtl = lang === 'ar'
  const BackIcon = isRtl ? ArrowRight : ArrowLeft

  if (!listing) {
    return (
      <div className="h-full flex flex-col items-center justify-center gap-4 px-6 text-center">
        <div className="text-5xl">🫥</div>
        <p className="app-muted font-bold">{t('listingGone')}</p>
        <button onClick={() => navigate('/')} className="hero-grad text-white rounded-2xl px-6 py-3 font-bold">{t('tabHome')}</button>
      </div>
    )
  }

  const mine = listing.sellerId === userId
  const exp = expiryState(listing)
  const sold = listing.status === 'sold'
  const dist = (settings.location && listing.lat != null && listing.lng != null)
    ? Math.round(maps.distance(settings.location.lat, settings.location.lng, listing.lat, listing.lng) / 1000)
    : null
  const cat = categoryOf(listing.category)

  const openChat = () => {
    const pair = [userId, listing.sellerId].sort().join('~')
    const convId = `c-${listing.id}-${pair}`
    navigate(`/chat/${encodeURIComponent(convId)}`, {
      state: {
        peer: { id: listing.sellerId, name: listing.sellerName },
        listing: { id: listing.id, title: listing.title, price: listing.price, image: listing.photos?.[0], country: listing.country },
      },
    })
  }

  const share = async () => {
    const text = `${listing.title} — ${formatPrice(listing.price, listing.country, lang)} · ${t('appName')} | ${t('appNameEn')}`
    try {
      if (navigator.share) await navigator.share({ title: listing.title, text, url: APP_URL })
      else {
        await navigator.clipboard.writeText(`${text}\n${APP_URL}`)
        alert(t('savedOk'))
      }
    } catch { /* user cancelled */ }
  }

  const toggleSold = async () => {
    setBusy(true)
    try { await db.updateShared('listings', listing.id, { status: sold ? 'active' : 'sold' }) } catch { alert(t('errorGeneric')) }
    setBusy(false)
  }

  const remove = async () => {
    setBusy(true)
    try {
      await db.deleteShared('listings', listing.id)
      navigate('/')
    } catch { alert(t('errorGeneric')); setBusy(false) }
  }

  return (
    <div className="h-full overflow-y-auto">
      {/* header */}
      <div className="sticky top-0 z-20 bg-[rgb(var(--surface)/0.92)] backdrop-blur border-b app-line px-4 py-3 flex items-center gap-3 pt-[calc(env(safe-area-inset-top,0px)+0.75rem)]">
        <button onClick={() => navigate(-1)} className="w-10 h-10 rounded-full surface-2 flex items-center justify-center app-text hover:bg-primary/10 transition-colors">
          <BackIcon className="w-5 h-5" />
        </button>
        <span className="font-display font-extrabold app-text flex items-center gap-2">{lang === 'ar' ? cat.ar : cat.en} <CategoryIcon id={cat.id} className="w-7 h-7 rounded-lg" iconSize="w-4 h-4" /></span>
        <button onClick={share} className="ms-auto w-10 h-10 rounded-full surface-2 flex items-center justify-center app-text hover:bg-primary/10 transition-colors">
          <Share2 className="w-4 h-4" />
        </button>
      </div>

      <div className="max-w-4xl mx-auto w-full pb-32">
        {/* photos */}
        <div className="relative">
          <SmartImage src={listing.photos?.[imgIdx]} label={listing.title} className="w-full h-72 md:h-96" />
          {(listing.photos?.length || 0) > 1 && (
            <>
              <button onClick={() => setImgIdx(i => (i - 1 + listing.photos.length) % listing.photos.length)} className="absolute top-1/2 -translate-y-1/2 start-2 w-9 h-9 rounded-full bg-black/45 text-white flex items-center justify-center">
                {isRtl ? <ArrowRight className="w-5 h-5" /> : <ArrowLeft className="w-5 h-5" />}
              </button>
              <button onClick={() => setImgIdx(i => (i + 1) % listing.photos.length)} className="absolute top-1/2 -translate-y-1/2 end-2 w-9 h-9 rounded-full bg-black/45 text-white flex items-center justify-center">
                {isRtl ? <ArrowLeft className="w-5 h-5" /> : <ArrowRight className="w-5 h-5" />}
              </button>
              <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5">
                {listing.photos.map((_, i) => (
                  <button key={i} onClick={() => setImgIdx(i)} className={`w-2 h-2 rounded-full transition-all ${i === imgIdx ? 'bg-white w-5' : 'bg-white/50'}`} />
                ))}
              </div>
            </>
          )}
          {sold && (
            <div className="absolute top-3 start-3 bg-secondary text-black font-extrabold text-sm px-3 py-1 rounded-full shadow">{t('sold')}</div>
          )}
        </div>

        <div className="px-4 md:px-8 -mt-5 relative z-10">
          {/* price card */}
          <div className="surface rounded-3xl border app-line shadow-lg p-5 pop">
            <div className="flex items-start justify-between gap-3">
              <h1 className="font-display text-xl md:text-2xl font-extrabold app-text leading-snug flex-1">{listing.title}</h1>
              <CategoryIcon id={cat.id} className="w-12 h-12 rounded-2xl" iconSize="w-6 h-6" />
            </div>
            <p className="text-primary font-display text-3xl font-extrabold mt-2">{formatPrice(listing.price, listing.country, lang)}</p>
            <div className="flex flex-wrap gap-2 mt-3">
              {exp === 'soon' && !sold && <span className="bg-orange-500/15 text-orange-500 text-xs font-bold px-3 py-1 rounded-full">⏳ {t('expiringSoon')}</span>}
              {exp === 'expired' && !sold && <span className="bg-red-500/15 text-red-500 text-xs font-bold px-3 py-1 rounded-full">⛔ {t('expired')}</span>}
              {listing.expiryDate && <span className="surface-2 app-text text-xs font-bold px-3 py-1 rounded-full flex items-center gap-1"><CalendarClock className="w-3.5 h-3.5" /> {t('expiresOn')} {listing.expiryDate}</span>}
              {listing.quantity && <span className="surface-2 app-text text-xs font-bold px-3 py-1 rounded-full flex items-center gap-1"><Package className="w-3.5 h-3.5" /> {listing.quantity}</span>}
              <span className="surface-2 app-text text-xs font-bold px-3 py-1 rounded-full flex items-center gap-1"><Tag className="w-3.5 h-3.5" /> {lang === 'ar' ? cat.ar : cat.en}</span>
            </div>
          </div>

          {/* description */}
          <div className="surface rounded-3xl border app-line p-5 mt-4 rise" style={{ animationDelay: '80ms' }}>
            <h2 className="font-display font-extrabold app-text mb-2">📝 {t('description')}</h2>
            <p className="app-text text-sm leading-relaxed whitespace-pre-wrap">{listing.description}</p>
          </div>

          {/* seller + location */}
          <div className="surface rounded-3xl border app-line p-5 mt-4 rise" style={{ animationDelay: '140ms' }}>
            <h2 className="font-display font-extrabold app-text mb-3">🏪 {t('seller')}</h2>
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full hero-grad text-white flex items-center justify-center font-display font-extrabold text-xl shrink-0">
                {(listing.sellerName || '؟')[0]}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-bold app-text flex items-center gap-1.5"><Store className="w-4 h-4 text-primary" /> {listing.sellerName || '—'}</p>
                <p className="app-muted text-xs flex items-center gap-1 mt-0.5">
                  <MapPin className="w-3.5 h-3.5" />
                  {listing.city || '—'}
                  {dist != null && <span className="text-secondary font-bold"> · {t('distanceAway', { km: dist })}</span>}
                </p>
              </div>
            </div>
            {listing.phone && <a href={`tel:${listing.phone}`} dir="ltr" className="block mt-3 text-center surface-2 rounded-xl py-2.5 text-sm font-bold text-primary">{listing.phone}</a>}
            <p className="app-muted text-[11px] mt-3">{t('postedOn')} {new Date(listing.createdAt).toLocaleDateString(lang === 'ar' ? 'ar' : 'en')}</p>
          </div>

          {/* owner controls */}
          {mine && (
            <div className="surface rounded-3xl border app-line p-5 mt-4 rise" style={{ animationDelay: '180ms' }}>
              <p className="app-muted text-xs mb-3">{t('myListingNote')}</p>
              <div className="flex gap-2">
                <button onClick={toggleSold} disabled={busy} className="flex-1 rounded-xl py-3 font-bold text-sm bg-primary/15 text-primary flex items-center justify-center gap-1.5 active:scale-95 transition-transform">
                  <CheckCircle2 className="w-4 h-4" /> {sold ? t('unmarkSold') : t('markSold')}
                </button>
                {confirmingDelete ? (
                  <div className="flex-1 flex gap-2">
                    <button onClick={remove} disabled={busy} className="flex-1 rounded-xl py-3 font-bold text-sm bg-red-600 text-white">{t('deleteListing')}</button>
                    <button onClick={() => setConfirmingDelete(false)} className="rounded-xl px-4 py-3 font-bold text-sm surface-2 app-muted">{t('close')}</button>
                  </div>
                ) : (
                  <button onClick={() => setConfirmingDelete(true)} className="rounded-xl px-4 py-3 font-bold text-sm bg-red-500/10 text-red-500 flex items-center gap-1.5">
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* CTA bar */}
      {!mine && (
        <div className="fixed bottom-0 inset-x-0 z-20 surface border-t app-line px-4 py-3 pb-[calc(env(safe-area-inset-bottom,0px)+0.75rem)]">
          <div className="max-w-4xl mx-auto flex items-center gap-3">
            <div className="flex-1 min-w-0">
              <p className="app-muted text-[11px]">{formatPrice(listing.price, listing.country, lang)}</p>
              <p className="app-text font-bold text-sm line-clamp-1">{listing.title}</p>
            </div>
            <button
              onClick={openChat}
              disabled={sold}
              className="hero-grad text-white rounded-2xl px-6 py-3.5 font-display font-extrabold shadow-lg flex items-center gap-2 active:scale-95 transition-transform disabled:opacity-40"
            >
              <MessageCircle className="w-5 h-5" /> {t('chatSeller')}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
