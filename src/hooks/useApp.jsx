import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { makeT } from '../i18n'

const SETTINGS_KEY = 'fayed_settings_v1'
const UID_KEY = 'fayed_uid_v1'

function deviceUserId() {
  let id = localStorage.getItem(UID_KEY)
  if (!id) {
    id = (crypto.randomUUID ? crypto.randomUUID() : 'u-' + Date.now() + '-' + Math.random().toString(36).slice(2))
    localStorage.setItem(UID_KEY, id)
  }
  return id
}

const DEFAULTS = {
  lang: 'ar',
  theme: 'day', // 'day' | 'night'
  country: 'EG',
  radiusKm: 25,
  name: '',
  phone: '',
  location: null, // { lat, lng, city }
  city: '',
  onboarded: false,
  joinedAt: new Date().toISOString(),
}

const Ctx = createContext(null)

export function AppProvider({ children }) {
  const [settings, setSettings] = useState(() => {
    try {
      const raw = localStorage.getItem(SETTINGS_KEY)
      if (raw) return { ...DEFAULTS, ...JSON.parse(raw) }
    } catch { /* ignore */ }
    return { ...DEFAULTS }
  })
  const [userId] = useState(deviceUserId)

  useEffect(() => {
    try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)) } catch { /* ignore */ }
  }, [settings])

  // apply theme + direction to <html>
  useEffect(() => {
    const root = document.documentElement
    root.classList.toggle('dark', settings.theme === 'night')
    root.style.setProperty('--color-bg', settings.theme === 'night' ? '10 17 14' : '248 246 240')
    root.dir = settings.lang === 'ar' ? 'rtl' : 'ltr'
    root.lang = settings.lang
  }, [settings.theme, settings.lang])

  const update = (patch) => setSettings(s => ({ ...s, ...patch }))
  const t = useMemo(() => makeT(settings.lang), [settings.lang])

  const value = useMemo(() => ({ settings, update, t, userId, lang: settings.lang }), [settings, t, userId])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useApp() {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useApp must be used inside AppProvider')
  return ctx
}
