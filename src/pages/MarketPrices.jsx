import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Search, TrendingDown, Store, RefreshCw, Info, ArrowUpDown, Sparkles, ChevronLeft, X,
} from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useApp } from '../hooks/useApp'
import { fetchPrices, groupRows, categoriesOf, unitPriceText, sizeAr, nameAr, fmtDate } from '../lib/market'

const SORTS = [
  { id: 'offers', ar: 'أكثر عروض', en: 'Most offers' },
  { id: 'price', ar: 'الأرخص سعراً', en: 'Lowest price' },
  { id: 'value', ar: 'سعر الوحدة', en: 'Unit price' },
]

export default function MarketPrices() {
  const { lang } = useApp()
  const ar = lang !== 'en'
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [cat, setCat] = useState('all')
  const [q, setQ] = useState('')
  const [sort, setSort] = useState('offers')

  useEffect(() => {
    let alive = true
    const load = async () => {
      try {
        const data = await fetchPrices()
        if (!alive) return
        setRows(data)
        setError('')
      } catch (e) {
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

  const groups = useMemo(() => groupRows(rows), [rows])
  const cats = useMemo(() => categoriesOf(groups), [groups])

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
    else if (sort === 'offers') sorted.sort((a, b) => b.items.length - a.items.length)
    else
      sorted.sort((a, b) => {
        const ua = a.bestUnit?.unit_price ?? Infinity
        const ub = b.bestUnit?.unit_price ?? Infinity
        return ua - ub
      })
    return sorted
  }, [groups, cat, q, sort])

  const lastUpdate = rows.length
    ? rows.reduce((a, b) => (a.fetched_at > b.fetched_at ? a : b)).fetched_at
    : null
  const offerCount = rows.length

  return (
    <div className="h-full overflow-y-auto pb-28">
      <div className="max-w-5xl mx-auto px-4 pt-4 space-y-4">
        <div>
          <h1 className="text-xl font-extrabold font-display app-text">{ar ? 'أسعار السوق' : 'Market Prices'}</h1>
          <p className="text-sm text-secondary mt-1">
            {ar
              ? `${groups.length} نوع منتج · ${offerCount} عرض من المتاجر — قارن السعر وسعر الوحدة (الكيلو/اللتر)`
              : `${groups.length} product types · ${offerCount} store offers — compare price and unit price`}
          </p>
        </div>

        <div className="rounded-2xl bg-primary/10 border border-primary/20 p-3 flex gap-2 items-start">
          <Info className="w-5 h-5 text-primary shrink-0 mt-0.5" />
          <div className="text-xs leading-5 app-text">
            <p className="font-bold">{ar ? 'أسعار حقيقية من المواقع الرسمية' : 'Real prices from official store sites'}</p>
            <p className="text-secondary">
              {ar
                ? 'تُجمع تلقائياً من جوميا مصر وسبينيس مصر كل 6 ساعات. كل صف يعرض المنتج بحجمه الحقيقي وسعر الوحدة، والسعر النهائي عند المتجر هو المرجع.'
                : 'Collected automatically from Jumia Egypt and Spinneys Egypt every 6 hours. Each row shows the real pack size and unit price; the store checkout price is final.'}
            </p>
            {lastUpdate && (
              <p className="mt-1 font-bold text-primary flex items-center gap-1">
                <RefreshCw className="w-3.5 h-3.5" />
                {ar ? 'آخر تحديث: ' : 'Last update: '}
                {fmtDate(lastUpdate, ar ? 'ar' : 'en')}
              </p>
            )}
          </div>
        </div>

        <div className="relative">
          <Search className="w-4 h-4 absolute top-1/2 -translate-y-1/2 start-3 text-secondary" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={ar ? 'ابحث عن منتج… سكر، أرز، موبايل، كنبة' : 'Search a product… sugar, rice, phone'}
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

        {loading && <p className="text-center text-secondary py-10">{ar ? 'جاري تحميل الأسعار…' : 'Loading prices…'}</p>}
        {error && <p className="text-center text-red-500 py-4 text-sm">{error}</p>}
        {!loading && !shown.length && !error && (
          <p className="text-center text-secondary py-10">{ar ? 'لا توجد نتائج' : 'No results'}</p>
        )}

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
          {shown.map((g) => (
            <Link
              key={g.key}
              to={`/prices/${g.category_key}/${g.key.split('/')[1]}`}
              className="rounded-2xl card-bg border border-black/5 shadow-sm overflow-hidden flex flex-col hover:shadow-md transition-shadow"
            >
              <div className="relative h-32 bg-white flex items-center justify-center p-2">
                {g.image ? (
                  <img src={g.image} alt="" loading="lazy" className="max-h-full max-w-full object-contain" />
                ) : (
                  <Store className="w-8 h-8 text-secondary/40" />
                )}
                {g.items.length > 1 && (
                  <span className="absolute top-1.5 end-1.5 text-[10px] font-extrabold bg-black/70 text-white rounded-full px-1.5 py-0.5 flex items-center gap-0.5">
                    <Store className="w-2.5 h-2.5" />
                    {g.stores.length}
                  </span>
                )}
              </div>
              <div className="p-2.5 flex-1 flex flex-col gap-1">
                <p className="text-sm font-extrabold app-text leading-snug line-clamp-2">{g.label_ar}</p>
                <p className="text-[11px] text-secondary truncate" dir="ltr">
                  {g.bestUnit?.name || g.cheapest.name}
                </p>
                <div className="mt-auto pt-1">
                  <p className="font-extrabold text-primary text-sm">
                    {g.cheapest.price} <span className="text-[11px] font-bold">{ar ? 'ج.م' : 'EGP'}</span>
                  </p>
                  {g.bestUnit?.unit_price ? (
                    <p className="text-[11px] font-bold text-emerald-600 flex items-center gap-0.5">
                      <Sparkles className="w-3 h-3" />
                      {unitPriceText(g.bestUnit, ar ? 'ar' : 'en')}
                    </p>
                  ) : (
                    <p className="text-[11px] text-secondary">{g.stores.length} {ar ? 'متجر' : 'store(s)'}</p>
                  )}
                </div>
              </div>
            </Link>
          ))}
        </div>

        <div className="rounded-2xl card-bg border border-black/5 p-4 text-xs text-secondary leading-6">
          <p className="font-bold app-text mb-1">{ar ? 'عن البيانات' : 'About the data'}</p>
          {ar ? (
            <>
              <p>• المصادر: جوميا مصر وسبينيس مصر — المواقع الرسمية، قراءة عامة مسموح بها في robots.txt.</p>
              <p>• التحديث تلقائي كل 6 ساعات، والصور والأسماء والحجوم من صفحات المتاجر نفسها.</p>
              <p>• سعر الوحدة محسوب من سعر المنتج ÷ حجم العبوة (كجم / لتر / قطعة) للمقارنة العادلة بين الأحجام.</p>
              <p>• متاجر أخرى (كارفور، طلبات مارت، هايبر وان، رابيت، بريدفاست، كازيون) تمنع القراءة الآلية، لذلك غير مشمولة.</p>
            </>
          ) : (
            <>
              <p>• Sources: Jumia Egypt and Spinneys Egypt, public pages their robots.txt allows.</p>
              <p>• Refreshed automatically every 6 hours; images, names and sizes come from the store pages.</p>
              <p>• Unit price = price ÷ pack size (kg / L / piece) for a fair comparison across sizes.</p>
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
