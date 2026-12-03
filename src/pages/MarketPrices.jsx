import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Search, Store, RefreshCw, Info, ArrowUpDown, Sparkles, ChevronDown, ChevronLeft, X, Globe,
} from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useApp } from '../hooks/useApp'
import { COUNTRIES } from '../i18n'
import {
  fetchPrices, groupRows, categoriesOf, unitPriceText, sizeAr, fmtDate, STORE_META,
  countryOfStore, currencyOf,
} from '../lib/market'

const SORTS = [
  { id: 'offers', ar: 'أكثر عروض', en: 'Most offers' },
  { id: 'price', ar: 'الأرخص سعراً', en: 'Lowest price' },
  { id: 'value', ar: 'سعر الوحدة', en: 'Unit price' },
]

const NO_DATA_REASON = {
  SA: { ar: 'لا يوجد متجر سعودي يسمح بالقراءة الآلية حالياً (نون، جرير، إكسترا تحجب القراءة).', en: 'No Saudi store allows automated reading yet.' },
  AE: { ar: 'لا يوجد متجر إماراتي يسمح بالقراءة الآلية حالياً (نون، كارفور، شرف دي جي تحجب القراءة).', en: 'No UAE store allows automated reading yet.' },
  KW: { ar: 'لم نجد متجراً كويتياً يسمح بالقراءة الآلية.', en: 'No Kuwaiti store found that allows automated reading.' },
  QA: { ar: 'لم نجد متجراً قطرياً يسمح بالقراءة الآلية.', en: 'No Qatari store found that allows automated reading.' },
  BH: { ar: 'لم نجد متجراً بحرينياً يسمح بالقراءة الآلية.', en: 'No Bahraini store found that allows automated reading.' },
  JO: { ar: 'لم نجد متجراً أردنياً يسمح بالقراءة الآلية.', en: 'No Jordanian store found that allows automated reading.' },
  IQ: { ar: 'لم نجد متجراً عراقياً يسمح بالقراءة الآلية.', en: 'No Iraqi store found that allows automated reading.' },
  DZ: { ar: 'لم نجد متجراً جزائرياً يسمح بالقراءة الآلية.', en: 'No Algerian store found that allows automated reading.' },
  TN: { ar: 'جوميا تونس تمنع كل الزواحف في robots.txt، لذلك لا توجد بيانات حقيقية.', en: 'Jumia Tunisia disallows all bots in robots.txt.' },
}

export default function MarketPrices() {
  const { lang } = useApp()
  const ar = lang !== 'en'
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [country, setCountry] = useState('EG')
  const [cat, setCat] = useState('all')
  const [q, setQ] = useState('')
  const [sort, setSort] = useState('offers')
  const [open, setOpen] = useState({})

  useEffect(() => {
    let alive = true
    const load = async () => {
      try {
        const data = await fetchPrices()
        if (!alive) return
        setRows(data)
        setError('')
      } catch {
        if (alive) setError(ar ? 'تعذر تحميل الأسعار — سيتم إعادة المحاولة تلقائياً' : 'Could not load prices, will retry')
      } finally {
        if (alive) setLoading(false)
      }
    }
    load()
    const ch = supabase
      .channel('live-market-' + Math.random().toString(36).slice(2))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'market_prices' }, () => load())
      .subscribe()
    return () => {
      alive = false
      supabase.removeChannel(ch)
    }
  }, [])

  const byCountry = useMemo(() => {
    const m = {}
    for (const r of rows) {
      const c = countryOfStore(r.store)
      ;(m[c] = m[c] || []).push(r)
    }
    return m
  }, [rows])

  const countryRows = byCountry[country] || []
  const groups = useMemo(() => groupRows(countryRows), [countryRows])
  const cats = useMemo(() => categoriesOf(groups), [groups])
  const cur = currencyOf(country, ar)

  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase()
    let list = groups
    if (cat !== 'all') list = list.filter((g) => g.category_key === cat)
    if (needle) {
      list = list.filter(
        (g) =>
          (g.label_ar || '').toLowerCase().includes(needle) ||
          g.items.some((i) => (i.name || '').toLowerCase().includes(needle) || (i.brand || '').toLowerCase().includes(needle))
      )
    }
    const sorted = [...list]
    if (sort === 'price') sorted.sort((a, b) => a.cheapest.price - b.cheapest.price)
    else if (sort === 'value')
      sorted.sort((a, b) => (a.bestUnit?.unit_price ?? Infinity) - (b.bestUnit?.unit_price ?? Infinity))
    else sorted.sort((a, b) => b.items.length - a.items.length)
    return sorted
  }, [groups, cat, q, sort])

  // group the product types into their category sections
  const sections = useMemo(() => {
    const m = new Map()
    for (const g of shown) {
      const k = g.category_key || 'other'
      if (!m.has(k)) m.set(k, { key: k, label: g.category_ar || k, types: [] })
      m.get(k).types.push(g)
    }
    return [...m.values()]
  }, [shown])

  const lastUpdate = countryRows.length
    ? countryRows.reduce((a, b) => (a.fetched_at > b.fetched_at ? a : b)).fetched_at
    : null

  const isOpen = (key) => (q.trim() ? true : open[key] ?? sections.length <= 1)

  return (
    <div className="h-full overflow-y-auto pb-28">
      <div className="max-w-3xl mx-auto px-4 pt-4 space-y-4">
        <div>
          <h1 className="text-xl font-extrabold font-display app-text">{ar ? 'أسعار السوق' : 'Market Prices'}</h1>
          <p className="text-sm text-secondary mt-1">
            {ar
              ? `${groups.length} نوع منتج · ${countryRows.length} عرض من المتاجر — كل منتج داخل قائمته مع سعر الوحدة`
              : `${groups.length} product types · ${countryRows.length} store offers, each product inside its own list`}
          </p>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto -mx-4 px-4 pb-1">
          <Globe className="w-4 h-4 text-secondary shrink-0" />
          {COUNTRIES.map((c) => {
            const n = (byCountry[c.code] || []).length
            const active = country === c.code
            return (
              <button
                key={c.code}
                onClick={() => { setCountry(c.code); setCat('all') }}
                className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-bold border flex items-center gap-1 ${
                  active ? 'bg-primary text-white border-primary' : 'app-line app-text hover:border-primary/50'
                }`}
              >
                <span>{c.flag}</span>
                {ar ? c.ar : c.en}
                <span className={`text-[10px] ${active ? 'text-white/80' : n ? 'text-secondary' : 'text-red-400'}`}>{n || '—'}</span>
              </button>
            )
          })}
        </div>

        {!loading && countryRows.length === 0 && (
          <div className="rounded-2xl card-bg border border-black/5 p-5 text-center space-y-2">
            <p className="font-extrabold app-text">
              {ar ? 'لا توجد أسعار حقيقية لهذا البلد بعد' : 'No real prices for this country yet'}
            </p>
            <p className="text-xs text-secondary leading-6">
              {(NO_DATA_REASON[country] || { ar: 'لم نجد متجراً يسمح بالقراءة الآلية.', en: 'No readable store found.' })[ar ? 'ar' : 'en']}
            </p>
            <p className="text-[11px] text-secondary">
              {ar
                ? 'لن نضع أسعاراً وهمية. عند توفر متجر يسمح بالقراءة الآلية سيُضاف هنا تلقائياً.'
                : 'We will not show invented prices. A readable store will be added here automatically.'}
            </p>
          </div>
        )}

        {countryRows.length > 0 && (
          <>
            <div className="rounded-2xl bg-primary/10 border border-primary/20 p-3 flex gap-2 items-start">
              <Info className="w-5 h-5 text-primary shrink-0 mt-0.5" />
              <div className="text-xs leading-5 app-text">
                <p className="font-bold">{ar ? 'أسعار حقيقية من المواقع الرسمية' : 'Real prices from official store sites'}</p>
                <p className="text-secondary">
                  {ar
                    ? 'تُجمع تلقائياً من صفحات المتاجر العامة التي يسمح robots.txt بقراءتها، كل 6 ساعات. كل سعر بحجم العبوة وسعر الوحدة، والسعر النهائي عند المتجر هو المرجع.'
                    : 'Collected automatically from public store pages their robots.txt allows, every 6 hours.'}
                </p>
                {lastUpdate && (
                  <p className="mt-1 font-bold text-primary flex items-center gap-1">
                    <RefreshCw className="w-3.5 h-3.5" />
                    {ar ? 'آخر تحديث: ' : 'Last update: '}{fmtDate(lastUpdate, ar ? 'ar' : 'en')}
                  </p>
                )}
              </div>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 absolute top-1/2 -translate-y-1/2 start-3 text-secondary" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder={ar ? 'ابحث عن منتج… سكر، أرز، موبايل' : 'Search a product…'}
                className="w-full rounded-xl border app-line bg-[rgb(var(--surface))] app-text ps-9 pe-9 py-2.5 text-sm outline-none focus:border-primary"
              />
              {q && (
                <button onClick={() => setQ('')} className="absolute top-1/2 -translate-y-1/2 end-3 text-secondary" aria-label="clear">
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="-mx-4 px-4 overflow-x-auto">
              <div className="flex gap-2 w-max pb-1">
                <Chip active={cat === 'all'} onClick={() => setCat('all')} label={ar ? 'الكل' : 'All'} count={groups.length} />
                {cats.map((c) => (
                  <Chip key={c.key} active={cat === c.key} onClick={() => setCat(c.key)} label={c.label} count={c.count} />
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <ArrowUpDown className="w-4 h-4 text-secondary shrink-0" />
              <div className="flex gap-1.5 flex-wrap">
                {SORTS.map((s) => (
                  <button
                    key={s.id}
                    onClick={() => setSort(s.id)}
                    className={`text-xs font-bold rounded-full px-3 py-1.5 border transition-colors ${
                      sort === s.id ? 'bg-primary text-white border-primary' : 'app-line app-text hover:border-primary/50'
                    }`}
                  >
                    {ar ? s.ar : s.en}
                  </button>
                ))}
              </div>
              <span className="ms-auto text-xs text-secondary">{shown.length}</span>
            </div>
          </>
        )}

        {loading && <p className="text-center text-secondary py-10">{ar ? 'جاري تحميل الأسعار…' : 'Loading prices…'}</p>}
        {error && <p className="text-center text-red-500 py-4 text-sm">{error}</p>}

        {/* one section per category, one list per product, every offer shown */}
        {sections.map((sec) => {
          const opened = isOpen(sec.key)
          return (
            <div key={sec.key} className="rounded-2xl card-bg border border-black/5 shadow-sm overflow-hidden">
              <button
                onClick={() => setOpen((o) => ({ ...o, [sec.key]: !opened }))}
                className="w-full px-4 py-3 flex items-center gap-2 border-b border-black/5"
              >
                <ChevronDown className={`w-4 h-4 text-secondary transition-transform ${opened ? '' : 'rotate-90 rtl:-rotate-90'}`} />
                <span className="font-extrabold app-text text-sm">{sec.label}</span>
                <span className="text-[11px] text-secondary ms-auto">
                  {sec.types.length} {ar ? 'نوع' : 'types'} · {sec.types.reduce((n, g) => n + g.items.length, 0)} {ar ? 'عرض' : 'offers'}
                </span>
              </button>

              {opened && (
                <div className="divide-y divide-black/5">
                  {sec.types.map((g) => (
                    <div key={g.key} className="px-3 py-3">
                      <div className="flex items-center gap-2 mb-2">
                        <Link
                          to={`/prices/${country}/${g.category_key}/${g.key.split('/')[1]}`}
                          className="font-extrabold app-text text-sm flex items-center gap-1"
                        >
                          {g.label_ar}
                          <ChevronLeft className="w-3.5 h-3.5 text-secondary" />
                        </Link>
                        <span className="text-[10px] text-secondary">
                          {g.items.length} {ar ? 'عرض' : 'offers'}
                        </span>
                        {g.bestUnit && (
                          <span className="text-[10px] font-bold text-emerald-600 flex items-center gap-0.5">
                            <Sparkles className="w-3 h-3" />
                            {unitPriceText(g.bestUnit, ar ? 'ar' : 'en')}
                          </span>
                        )}
                      </div>
                      <ul className="space-y-1.5">
                        {g.items.map((r, i) => (
                          <li key={r.url || i} className="flex items-center gap-2 rounded-xl surface-2 px-2 py-1.5">
                            <div className="w-9 h-9 shrink-0 bg-white rounded-lg flex items-center justify-center p-0.5 border border-black/5">
                              {r.image ? <img src={r.image} alt="" loading="lazy" className="max-h-full max-w-full object-contain" /> : null}
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="text-[11px] font-bold app-text truncate">
                                {g.label_ar}{sizeAr(r) ? ` · ${sizeAr(r)}` : ''}
                              </p>
                              <p className="text-[10px] text-secondary truncate" dir="ltr">{r.name}</p>
                              <p className="text-[10px] text-secondary">
                                {ar ? STORE_META[r.store]?.ar || r.store : r.store}
                                {r.unit_price && r.unit_basis === g.basis ? ` · ${unitPriceText(r, ar ? 'ar' : 'en')}` : ''}
                              </p>
                            </div>
                            <div className="text-left shrink-0">
                              <p className="font-extrabold text-primary text-xs">
                                {r.price} <span className="text-[9px]">{cur}</span>
                              </p>
                              {i === 0 && g.items.length > 1 && (
                                <span className="text-[9px] font-bold text-emerald-600">{ar ? 'أفضل قيمة' : 'best'}</span>
                              )}
                            </div>
                            {r.url && (
                              <a href={r.url} target="_blank" rel="noreferrer" className="text-secondary shrink-0" aria-label="open">
                                <ChevronLeft className="w-3.5 h-3.5 rtl:rotate-180" />
                              </a>
                            )}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )
        })}

        <div className="rounded-2xl card-bg border border-black/5 p-4 text-xs text-secondary leading-6">
          <p className="font-bold app-text mb-1">{ar ? 'عن البيانات' : 'About the data'}</p>
          {ar ? (
            <>
              <p>• مصر: جوميا مصر + سبينيس مصر. المغرب: جوميا المغرب (بالدرهم).</p>
              <p>• لا تُعرض أي أسعار لبلد لا يوجد فيه متجر يسمح بالقراءة الآلية — لا بيانات وهمية.</p>
              <p>• سعر الوحدة = سعر المنتج ÷ حجم العبوة (كجم / لتر / قطعة)، ويُقارن داخل نفس النوع فقط.</p>
            </>
          ) : (
            <>
              <p>• Egypt: Jumia Egypt + Spinneys Egypt. Morocco: Jumia Morocco (MAD).</p>
              <p>• No prices are shown for a country without a readable store — no invented data.</p>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

function Chip({ active, onClick, label, count }) {
  return (
    <button
      onClick={onClick}
      className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-bold border flex items-center gap-1 transition-colors ${
        active ? 'bg-primary text-white border-primary' : 'app-line app-text hover:border-primary/50'
      }`}
    >
      {label}
      <span className={`text-[10px] ${active ? 'text-white/80' : 'text-secondary'}`}>{count}</span>
    </button>
  )
}
