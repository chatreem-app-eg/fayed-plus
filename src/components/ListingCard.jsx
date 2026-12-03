import { MapPin, CalendarClock } from 'lucide-react'
import SmartImage from './SmartImage'
import { formatPrice } from '../i18n'

export function expiryState(listing) {
  if (!listing.expiryDate) return null
  const days = Math.ceil((new Date(listing.expiryDate + 'T23:59:59') - Date.now()) / 86400000)
  if (days < 0) return 'expired'
  if (days <= 7) return 'soon'
  return 'ok'
}

export default function ListingCard({ listing, t, countryCode, lang, distanceKm, onClick, index = 0 }) {
  const exp = expiryState(listing)
  const sold = listing.status === 'sold'

  return (
    <button
      onClick={onClick}
      className="rise text-start surface rounded-2xl border app-line overflow-hidden shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 flex flex-col"
      style={{ animationDelay: `${Math.min(index, 8) * 50}ms` }}
    >
      <div className="relative">
        <SmartImage
          src={listing.photos?.[0]}
          label={listing.title}
          className="h-32 md:h-40 w-full"
        />
        {listing.photos?.length > 1 && (
          <span className="absolute top-2 end-2 bg-black/55 text-white text-[10px] px-1.5 py-0.5 rounded-full">
            📷 {listing.photos.length}
          </span>
        )}
        {sold && (
          <span className="absolute top-2 start-2 bg-secondary text-black text-[10px] font-bold px-2 py-0.5 rounded-full">
            {t('sold')}
          </span>
        )}
        {!sold && exp === 'soon' && (
          <span className="absolute top-2 start-2 bg-orange-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
            {t('expiringSoon')}
          </span>
        )}
        {!sold && exp === 'expired' && (
          <span className="absolute top-2 start-2 bg-red-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
            {t('expired')}
          </span>
        )}
      </div>

      <div className="p-2.5 flex flex-col gap-1 flex-1">
        <h3 className="app-text font-bold text-[13px] leading-snug line-clamp-2">{listing.title}</h3>
        <span className="text-primary font-display font-extrabold text-base">{formatPrice(listing.price, countryCode, lang)}</span>
        <div className="mt-auto flex items-center gap-1 app-muted text-[11px]">
          <MapPin className="w-3 h-3 shrink-0" />
          <span className="line-clamp-1">
            {listing.city || '—'}
            {distanceKm != null && <span className="text-secondary font-bold"> · {distanceKm} {t('km')}</span>}
          </span>
        </div>
        {listing.expiryDate && !sold && (
          <div className="flex items-center gap-1 app-muted text-[10px]">
            <CalendarClock className="w-3 h-3 shrink-0" />
            <span>{t('expiresOn')} {listing.expiryDate}</span>
          </div>
        )}
      </div>
    </button>
  )
}
