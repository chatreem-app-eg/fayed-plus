import { useEffect, useMemo, useState } from 'react'
import { Search, Wrench, Phone, MapPin, Clock, Globe, Info, ExternalLink } from 'lucide-react'
import { useApp } from '../hooks/useApp'

const DATA_URL = `${import.meta.env.BASE_URL}data/repair-workers.json`

const COUNTRY_AR = { EG: 'مصر', MA: 'المغرب' }

export default function Workers() {
  const { settings } = useApp()
  const ar = settings.lang !== 'en'
  const [doc, setDoc] = useState(null)
  const [err, setErr] = useState('')
  const [q, setQ] = useState('')
  const [spec, setSpec] = useState('all')
  const [gov, setGov] = useState('all')

  useEffect(() => {
    let alive = true
    fetch(DATA_URL, { cache: 'no-cache' })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((d) => alive && setDoc(d))
      .catch(() => alive && setErr(ar ? 'تعذر تحميل الدليل' : 'Could not load the directory'))
    return () => { alive = false }
  }, [ar])

  const rows = doc?.rows || []
  const [country, setCountry] = useState('')
  const countryList = useMemo(() => {
    const m = new Map()
    for (const r of rows) m.set(r.country, (m.get(r.country) || 0) + 1)
    return [...m.entries()]
  }, [rows])
  const active = country || countryList[0]?.[0] || 'EG'
  const mine = useMemo(() => rows.filter((r) => r.country === active), [rows, active])

  const specs = useMemo(() => {
    const m = new Map()
    for (const r of mine) m.set(r.specialty, (m.get(r.specialty) || 0) + 1)
    return [...m.entries()].sort((a, b) => b[1] - a[1])
  }, [mine])

  const govs = useMemo(() => {
    const m = new Map()
    for (const r of mine) if (r.gov) m.set(r.gov, (m.get(r.gov) || 0) + 1)
    return [...m.entries()].sort((a, b) => b[1] - a[1])
  }, [mine])

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase()
    return mine.filter((r) => {
      if (spec !== 'all' && r.specialty !== spec) return false
      if (gov !== 'all' && r.gov !== gov) return false
      if (!needle) return true
      return [r.name, r.name_en, r.specialty_ar, r.city, r.gov, r.street, r.phone].join(' ').toLowerCase().includes(needle)
    })
  }, [mine, q, spec, gov])

  const specName = (k) => mine.find((r) => r.specialty === k)?.specialty_ar || k

  return (
    <div className="h-full overflow-y-auto pb-28">
      <div className="max-w-3xl mx-auto px-4 md:px-6 pt-5">
        <h1 className="font-display font-extrabold app-text text-xl flex items-center gap-2">
          <Wrench className="w-5 h-5 text-primary" />
          {ar ? 'فنيين وصيانة' : 'Repair & maintenance workers'}
        </h1>
        <p className="app-muted text-xs font-bold mt-1">
          {doc ? (ar ? `${mine.length} فني وورشة — التخصص والعنوان ورقم الهاتف` : `${mine.length} workers — specialty, area and phone`) : (ar ? 'جاري التحميل…' : 'Loading…')}
        </p>

        <div className="mt-3 rounded-2xl bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200/60 p-3 text-[11px] font-bold text-emerald-800 dark:text-emerald-200 leading-relaxed">
          <p className="flex items-start gap-1">
            <Info className="w-3.5 h-3.5 mt-0.5 shrink-0" />
            <span>
              {ar
                ? 'دليل حقيقي من بيانات OpenStreetMap المفتوحة (رخصة ODbL). الأرقام والعناوين كما سجّلها المتطوعون على الخريطة، والمحافظة مقدّرة من موقع النقطة. اتصل قبل الذهاب للتأكد من السعر والتوفر.'
                : 'Real listings from open OpenStreetMap data (ODbL). Numbers and addresses are as mapped by volunteers; governorate is estimated from coordinates. Call first to confirm price and availability.'}
            </span>
          </p>
        </div>

        {countryList.length > 1 && (
          <div className="mt-3 flex gap-1.5 overflow-x-auto pb-1">
            {countryList.map(([code, n]) => (
              <Chip key={code} active={active === code} onClick={() => setCountry(code)} label={`${COUNTRY_AR[code] || code} ${n}`} />
            ))}
          </div>
        )}

        <div className="mt-3 relative">
          <Search className="w-4 h-4 absolute top-1/2 -translate-y-1/2 start-3 text-secondary" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={ar ? 'ابحث باسم المحل أو التخصص أو المنطقة…' : 'Search name, specialty or area…'}
            className="w-full h-11 rounded-2xl card-bg border app-line ps-9 pe-3 text-sm font-bold app-text outline-none focus:ring-2 ring-primary/30"
          />
        </div>

        <div className="mt-3 flex gap-1.5 overflow-x-auto pb-1">
          <Chip active={spec === 'all'} onClick={() => setSpec('all')} label={`${ar ? 'الكل' : 'All'} ${mine.length}`} />
          {specs.map(([k, n]) => (
            <Chip key={k} active={spec === k} onClick={() => setSpec(k)} label={`${specName(k)} ${n}`} />
          ))}
        </div>

        {govs.length > 1 && (
          <div className="mt-2 flex gap-1.5 overflow-x-auto pb-1">
            <Chip small active={gov === 'all'} onClick={() => setGov('all')} label={ar ? 'كل المحافظات' : 'All governorates'} />
            {govs.map(([g, n]) => (
              <Chip key={g} small active={gov === g} onClick={() => setGov(g)} label={`${g} ${n}`} />
            ))}
          </div>
        )}

        {err && <p className="text-center app-muted font-bold py-10 text-sm">{err}</p>}

        <div className="mt-3 space-y-2">
          {list.map((r) => (
            <div key={r.id} className="rounded-2xl card-bg border app-line p-3">
              <div className="flex items-start gap-2">
                <div className="flex-1 min-w-0">
                  <p className="font-extrabold app-text text-sm truncate">{r.name}</p>
                  {r.name_en && r.name_en !== r.name && (
                    <p className="text-[10px] text-secondary font-bold truncate">{r.name_en}</p>
                  )}
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mt-1 text-[11px] font-bold text-secondary">
                    <span className="rounded-full bg-primary/10 text-primary px-2 py-0.5">{r.specialty_ar}</span>
                    {(r.gov || r.city) && (
                      <span className="flex items-center gap-0.5">
                        <MapPin className="w-3 h-3" />
                        {[r.gov, r.city, r.street].filter(Boolean).join(' · ')}
                      </span>
                    )}
                    {r.hours && (
                      <span className="flex items-center gap-0.5"><Clock className="w-3 h-3" />{r.hours}</span>
                    )}
                  </div>
                </div>
                <a
                  href={`tel:${r.phone}`}
                  className="shrink-0 hero-grad text-white rounded-xl px-3 py-2 text-[11px] font-extrabold flex items-center gap-1 active:scale-95"
                >
                  <Phone className="w-3.5 h-3.5" />
                  {ar ? 'اتصال' : 'Call'}
                </a>
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-3 text-[11px] font-bold">
                <span dir="ltr" className="app-text">{r.phone_display}</span>
                {r.lat != null && (
                  <a
                    href={`https://www.openstreetmap.org/?mlat=${r.lat}&mlon=${r.lon}#map=18/${r.lat}/${r.lon}`}
                    target="_blank" rel="noreferrer"
                    className="text-primary flex items-center gap-0.5"
                  >
                    <MapPin className="w-3 h-3" />{ar ? 'الموقع على الخريطة' : 'Map'}
                  </a>
                )}
                {r.website && (
                  <a href={r.website} target="_blank" rel="noreferrer" className="text-primary flex items-center gap-0.5 max-w-[45%] truncate">
                    <Globe className="w-3 h-3" />{ar ? 'الموقع' : 'Website'}
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>

        {doc && list.length === 0 && (
          <p className="text-center app-muted font-bold py-12 text-sm">
            {ar ? 'لا نتائج مطابقة. جرّب تخصصاً أو محافظة أخرى.' : 'No matches. Try another specialty or governorate.'}
          </p>
        )}

        {doc && (
          <div className="mt-4 rounded-2xl card-bg border app-line p-3 text-[11px] font-bold text-secondary leading-relaxed">
            <p className="app-text font-extrabold mb-1 flex items-center gap-1"><Info className="w-3.5 h-3.5" />{ar ? 'عن البيانات' : 'About the data'}</p>
            <p>• {ar ? 'المصدر: OpenStreetMap — بيانات مفتوحة، © مساهمو OpenStreetMap، رخصة ODbL 1.0.' : 'Source: OpenStreetMap, © OpenStreetMap contributors, ODbL 1.0.'}</p>
            <p>• {ar ? 'نُشرت فقط الأماكن العامة التي سجّل أصحابها أو المتطوعون رقم هاتف عليها. لا أرقام مُختلقة.' : 'Only public places with a mapped phone number are listed. No invented numbers.'}</p>
            <p>• {ar ? 'التخصص مأخوذ من تصنيف المكان على الخريطة، وقد يكون المحل يقدم خدمات أخرى — اسأل بالتليفون.' : 'Specialty comes from the map category; the shop may do more — ask on the phone.'}</p>
            <p className="mt-1">
              <a className="text-primary inline-flex items-center gap-0.5" href={doc.license_url} target="_blank" rel="noreferrer">
                {ar ? 'تفاصيل الرخصة' : 'License'} <ExternalLink className="w-3 h-3" />
              </a>
            </p>
          </div>
        )}
      </div>
    </div>
  )
}

function Chip({ active, onClick, label, small }) {
  return (
    <button
      onClick={onClick}
      className={`shrink-0 rounded-full font-extrabold transition-colors ${small ? 'px-2.5 py-1 text-[10px]' : 'px-3 py-1.5 text-[11px]'} ${
        active ? 'hero-grad text-white shadow' : 'card-bg border app-line app-text'
      }`}
    >
      {label}
    </button>
  )
}
