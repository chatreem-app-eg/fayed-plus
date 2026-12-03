import { useState } from 'react'
import { Moon, Sun, MapPin, Check, ChevronLeft, ChevronRight } from 'lucide-react'
import { useApp } from '../hooks/useApp'
import { COUNTRIES, RADII, radiusLabel } from '../i18n'
import { maps } from '../lib/maps'
import { makeT } from '../i18n'

const LOGO = 'https://api.whacka.app/storage/v1/object/public/app-images/b3dd1184-cfc0-48c3-9723-b8abd6906dec/images/fayed_logo.png'

export default function Onboarding() {
  const { settings, update, t, lang } = useApp()
  const [step, setStep] = useState(0)
  const [name, setName] = useState(settings.name || '')
  const [phone, setPhone] = useState(settings.phone || '')
  const [locState, setLocState] = useState(settings.location ? 'on' : 'idle') // idle | busy | on | denied

  const isRtl = lang === 'ar'
  const NextIcon = isRtl ? ChevronLeft : ChevronRight

  // local translator for the language-picker step (before lang is committed)
  const lt = makeT(settings.lang)

  const steps = ['welcome', 'lang', 'country', 'name', 'radius', 'theme']
  const total = steps.length

  const go = (n) => setStep(Math.max(0, Math.min(total - 1, n)))

  const canNext = () => {
    if (steps[step] === 'country') return !!settings.country
    if (steps[step] === 'name') return name.trim().length >= 2
    return true
  }

  const onNext = async () => {
    if (steps[step] === 'name') update({ name: name.trim(), phone: phone.trim() })
    if (step === total - 1) {
      update({ name: name.trim(), phone: phone.trim(), onboarded: true })
      return
    }
    go(step + 1)
  }

  const detectLocation = async () => {
    setLocState('busy')
    try {
      const pos = await maps.getCurrentLocation()
      let city = ''
      try {
        const place = await maps.reverseGeocode(pos.lat, pos.lng)
        city = place?.address || ''
      } catch { /* city optional */ }
      update({ location: { lat: pos.lat, lng: pos.lng, city } })
      setLocState('on')
    } catch {
      setLocState('denied')
    }
  }

  return (
    <div className="h-full overflow-y-auto" style={{ direction: isRtl ? 'rtl' : 'ltr' }}>
      <div className="min-h-full flex flex-col px-6 pt-[calc(env(safe-area-inset-top,0px)+1.5rem)] pb-[calc(env(safe-area-inset-bottom,0px)+1.5rem)] max-w-lg mx-auto w-full">

        {/* progress dots */}
        {step > 0 && (
          <div className="flex items-center gap-1.5 justify-center mb-4">
            {steps.map((s, i) => (
              <span key={s} className={`h-1.5 rounded-full transition-all duration-300 ${i === step ? 'w-6 bg-primary' : i < step ? 'w-1.5 bg-primary/50' : 'w-1.5 bg-primary/20'}`} />
            ))}
          </div>
        )}

        {/* ── WELCOME ── */}
        {steps[step] === 'welcome' && (
          <div className="flex-1 flex flex-col items-center justify-center text-center gap-5 pop">
            <img src={LOGO} alt="Fayed Plus" className="w-32 h-32 drop-shadow-xl" />
            <div>
              <h1 className="font-display text-4xl font-extrabold app-text">{lt('appName')} <span className="text-primary">|</span> <span className="text-2xl text-primary">{lt('appNameEn')}</span></h1>
              <p className="text-secondary font-display text-xl font-bold mt-2">{lt('tagline')}</p>
            </div>
            <p className="app-muted text-sm leading-relaxed max-w-xs">
              {settings.lang === 'ar'
                ? 'سوقك لبيع وشراء فائض المخزون والتصفية ومنتجات الأطعمة — بأسعار مناسبة ومن أقرب مكان إليك'
                : 'Your marketplace for surplus stock, clearance and near-expiry food — fair prices, closest range to you'}
            </p>
          </div>
        )}

        {/* ── LANGUAGE ── */}
        {steps[step] === 'lang' && (
          <div className="flex-1 flex flex-col justify-center gap-5 pop">
            <h2 className="font-display text-2xl font-extrabold app-text text-center">{lt('pickLang')}</h2>
            <div className="grid grid-cols-2 gap-3">
              {[{ code: 'ar', label: 'العربية', sub: 'Arabic' }, { code: 'en', label: 'English', sub: 'الإنجليزية' }].map(l => (
                <button
                  key={l.code}
                  onClick={() => update({ lang: l.code })}
                  className={`rounded-2xl border-2 p-6 flex flex-col items-center gap-1 transition-all ${settings.lang === l.code ? 'border-primary bg-primary/10 scale-105 shadow-md' : 'app-line surface hover:border-primary/40'}`}
                >
                  <span className="text-3xl">{l.code === 'ar' ? '🇸🇦' : '🇬🇧'}</span>
                  <span className="font-display font-bold text-lg app-text">{l.label}</span>
                  <span className="app-muted text-xs">{l.sub}</span>
                  {settings.lang === l.code && <Check className="w-5 h-5 text-primary mt-1" />}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* ── COUNTRY ── */}
        {steps[step] === 'country' && (
          <div className="flex-1 flex flex-col justify-center gap-4 pop">
            <div className="text-center">
              <h2 className="font-display text-2xl font-extrabold app-text">{t('pickCountry')}</h2>
              <p className="app-muted text-sm mt-1">{t('pickCountryHint')}</p>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {COUNTRIES.map(c => (
                <button
                  key={c.code}
                  onClick={() => update({ country: c.code })}
                  className={`rounded-2xl border-2 p-3.5 flex items-center gap-3 transition-all ${settings.country === c.code ? 'border-primary bg-primary/10 shadow-md' : 'app-line surface hover:border-primary/40'}`}
                >
                  <span className="text-3xl">{c.flag}</span>
                  <span className="text-start">
                    <span className="block font-bold app-text text-sm">{lang === 'ar' ? c.ar : c.en}</span>
                    <span className="block app-muted text-[11px]">{lang === 'ar' ? c.symbolAr : c.symbolEn} · {c.currency}</span>
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* ── NAME ── */}
        {steps[step] === 'name' && (
          <div className="flex-1 flex flex-col justify-center gap-4 pop">
            <div className="text-center">
              <h2 className="font-display text-2xl font-extrabold app-text">{t('yourName')}</h2>
              <p className="app-muted text-sm mt-1 max-w-xs mx-auto">{t('nameHint')}</p>
            </div>
            <input
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder={t('namePlaceholder')}
              className="surface border-2 app-line focus:border-primary outline-none rounded-2xl px-4 py-4 text-lg font-bold app-text text-center placeholder:font-normal placeholder:app-muted placeholder:text-sm"
              autoFocus
            />
            <input
              value={phone}
              onChange={e => setPhone(e.target.value)}
              placeholder={t('phoneOptional')}
              type="tel"
              dir="ltr"
              className="surface border app-line focus:border-primary outline-none rounded-2xl px-4 py-3 text-sm app-text text-center placeholder:app-muted"
            />
          </div>
        )}

        {/* ── RADIUS + LOCATION ── */}
        {steps[step] === 'radius' && (
          <div className="flex-1 flex flex-col justify-center gap-4 pop">
            <div className="text-center">
              <h2 className="font-display text-2xl font-extrabold app-text">📍 {t('pickRadius')}</h2>
              <p className="app-muted text-sm mt-1 max-w-xs mx-auto">{t('radiusHint')}</p>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {RADII.map(r => (
                <button
                  key={r.km}
                  onClick={() => update({ radiusKm: r.km })}
                  className={`rounded-xl border-2 py-3 text-sm font-bold transition-all ${settings.radiusKm === r.km ? 'border-primary bg-primary/10 text-primary' : 'app-line surface app-text hover:border-primary/40'}`}
                >
                  {radiusLabel(r.km, t)}
                </button>
              ))}
            </div>
            <button
              onClick={detectLocation}
              disabled={locState === 'busy'}
              className={`rounded-2xl py-4 font-bold flex items-center justify-center gap-2 transition-all ${locState === 'on' ? 'bg-primary/15 text-primary border-2 border-primary' : 'hero-grad text-white shadow-lg'}`}
            >
              <MapPin className="w-5 h-5" />
              {locState === 'busy' ? t('locating') : locState === 'on' ? t('locationOn') : t('enableLocation')}
            </button>
            {locState === 'denied' && <p className="text-orange-500 text-xs text-center">{t('locationDenied')}</p>}
          </div>
        )}

        {/* ── THEME ── */}
        {steps[step] === 'theme' && (
          <div className="flex-1 flex flex-col justify-center gap-5 pop">
            <h2 className="font-display text-2xl font-extrabold app-text text-center">🎨 {t('pickTheme')}</h2>
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => update({ theme: 'day' })}
                className={`rounded-2xl border-2 p-6 flex flex-col items-center gap-2 transition-all ${settings.theme === 'day' ? 'border-secondary bg-secondary/10 scale-105 shadow-md' : 'app-line surface hover:border-secondary/50'}`}
              >
                <Sun className="w-10 h-10 text-amber-500" />
                <span className="font-display font-bold text-lg app-text">{t('themeDay')}</span>
              </button>
              <button
                onClick={() => update({ theme: 'night' })}
                className={`rounded-2xl border-2 p-6 flex flex-col items-center gap-2 transition-all ${settings.theme === 'night' ? 'border-primary bg-primary/10 scale-105 shadow-md' : 'app-line surface hover:border-primary/40'}`}
              >
                <Moon className="w-10 h-10 text-indigo-400" />
                <span className="font-display font-bold text-lg app-text">{t('themeNight')}</span>
              </button>
            </div>
          </div>
        )}

        {/* nav buttons */}
        <div className="flex items-center gap-3 mt-8">
          {step > 0 && (
            <button onClick={() => go(step - 1)} className="surface border app-line rounded-2xl px-5 py-3.5 font-bold app-muted flex items-center gap-1 hover:border-primary/40 transition-colors">
              {t('back')}
            </button>
          )}
          <button
            onClick={onNext}
            disabled={!canNext()}
            className="flex-1 hero-grad text-white rounded-2xl py-3.5 font-display font-extrabold text-lg shadow-lg disabled:opacity-40 flex items-center justify-center gap-2 active:scale-[0.98] transition-transform"
          >
            {step === total - 1 ? t('start') : t('next')}
            <NextIcon className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  )
}
