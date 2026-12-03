import { useEffect, useMemo, useState } from 'react'
import { TrendingDown, TrendingUp, Store, ExternalLink, RefreshCw, Info, MapPin } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useApp } from '../hooks/useApp'

const STORE_META = {
  'Jumia Egypt': { ar: 'جوميا مصر', site: 'https://www.jumia.com.eg', note_ar: 'متجر إلكتروني — توصيل للمنازل', branches_ar: null },
  'Spinneys Egypt': { ar: 'سبينيس مصر', site: 'https://spinneys-egypt.com', note_ar: 'سوبر ماركت — فروع داخل مصر', branches_ar: 'https://spinneys-egypt.com/en/stores' },
}

export default function MarketPrices() {
  const { t, lang } = useApp()
  const ar = lang !== 'en'
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let alive = true
    const load = async () => {
      const { data } = await supabase.from('market_prices').select('*').order('query_key')
      if (alive) { setRows(data || []); setLoading(false) }
    }
    load()
    const ch = supabase.channel('live-market-' + Math.random().toString(36).slice(2))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'market_prices' }, () => load())
      .subscribe()
    return () => { alive = false; supabase.removeChannel(ch) }
  }, [])

  const groups = useMemo(() => {
    const g = {}
    for (const r of rows) {
      ;(g[r.query_key] = g[r.query_key] || { label_ar: r.label_ar, items: [] }).items.push(r)
    }
    for (const k of Object.keys(g)) g[k].items.sort((a, b) => a.price - b.price)
    return Object.entries(g)
  }, [rows])

  const lastUpdate = rows.length ? rows.reduce((a, b) => (a.fetched_at > b.fetched_at ? a : b)).fetched_at : null
  const fmtDate = (iso) => new Date(iso).toLocaleString(ar ? 'ar-EG' : 'en-GB', { dateStyle: 'medium', timeStyle: 'short' })

  return (
    <div className="h-full overflow-y-auto pb-24">
      <div className="max-w-2xl mx-auto px-4 pt-4 space-y-4">
        <div>
          <h1 className="text-xl font-extrabold font-display app-text">{ar ? 'أسعار السوق' : 'Market Prices'}</h1>
          <p className="text-sm text-secondary mt-1">
            {ar ? 'قارن أسعار المنتجات بين المتاجر — مرتبة من الأرخص للأغلى' : 'Compare product prices across stores, sorted cheapest first'}
          </p>
        </div>

        <div className="rounded-2xl bg-primary/10 border border-primary/20 p-3 flex gap-2 items-start">
          <Info className="w-5 h-5 text-primary shrink-0 mt-0.5" />
          <div className="text-xs leading-5 app-text">
            <p className="font-bold">{ar ? 'بيانات حقيقية من المواقع الرسمية' : 'Real data from official sites'}</p>
            <p>
              {ar
                ? 'الأسعار تُجمع تلقائياً من المواقع الرسمية للمتاجر (جوميا مصر، سبينيس مصر) كل 6 ساعات. كل سعر يخص المنتج الموضح اسمه وحجمه بجانبه، وقد تختلف الأسعار حسب الحجم أو الفرع. السعر النهائي عند المتجر هو المرجع.'
                : 'Prices are collected automatically from official store sites (Jumia Egypt, Spinneys Egypt) every 6 hours. Each price is for the exact named product and size shown. The store checkout price is the final reference.'}
            </p>
            {lastUpdate && (
              <p className="mt-1 font-bold text-primary flex items-center gap-1">
                <RefreshCw className="w-3.5 h-3.5" />
                {ar ? 'آخر تحديث: ' : 'Last update: '}{fmtDate(lastUpdate)}
              </p>
            )}
          </div>
        </div>

        {loading && <p className="text-center text-secondary py-10">{ar ? 'جاري التحميل…' : 'Loading…'}</p>}
        {!loading && groups.length === 0 && (
          <p className="text-center text-secondary py-10">{ar ? 'لا توجد أسعار متاحة بعد — سيتم التحديث تلقائياً' : 'No prices yet, updates run automatically'}</p>
        )}

        {groups.map(([key, g]) => (
          <div key={key} className="rounded-2xl card-bg shadow-sm border border-black/5 overflow-hidden">
            <div className="px-4 py-3 border-b border-black/5 flex items-center justify-between">
              <h2 className="font-extrabold app-text">{ar ? g.label_ar : key}</h2>
              <span className="text-xs text-secondary">{g.items.length} {ar ? 'متجر' : 'store(s)'}</span>
            </div>
            <div className="divide-y divide-black/5">
              {g.items.map((r, i) => {
                const cheapest = g.items.length > 1 && i === 0
                const priciest = g.items.length > 1 && i === g.items.length - 1
                const meta = STORE_META[r.store] || {}
                return (
                  <div key={r.id} className={`px-4 py-3 flex items-center gap-3 ${cheapest ? 'bg-emerald-50 dark:bg-emerald-900/20' : ''}`}>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-sm app-text flex items-center gap-1">
                          <Store className="w-3.5 h-3.5 text-primary" />
                          {ar ? (meta.ar || r.store) : r.store}
                        </span>
                        {cheapest && (
                          <span className="text-[10px] font-extrabold bg-emerald-600 text-white rounded-full px-2 py-0.5 flex items-center gap-0.5">
                            <TrendingDown className="w-3 h-3" />{ar ? 'أرخص سعر' : 'Cheapest'}
                          </span>
                        )}
                        {priciest && (
                          <span className="text-[10px] font-extrabold bg-red-500 text-white rounded-full px-2 py-0.5 flex items-center gap-0.5">
                            <TrendingUp className="w-3 h-3" />{ar ? 'أعلى سعر' : 'Priciest'}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-secondary mt-0.5 truncate">{r.name}</p>
                    </div>
                    <div className="text-left shrink-0">
                      <p className="font-extrabold text-primary">{r.price} {ar ? 'ج.م' : 'EGP'}</p>
                      {r.old_price && r.old_price > r.price && (
                        <p className="text-[11px] text-secondary line-through">{r.old_price} {ar ? 'ج.م' : 'EGP'}</p>
                      )}
                    </div>
                    {r.url && (
                      <a href={r.url} target="_blank" rel="noreferrer" className="shrink-0 text-secondary hover:text-primary" aria-label="open">
                        <ExternalLink className="w-4 h-4" />
                      </a>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        ))}

        <div className="rounded-2xl card-bg shadow-sm border border-black/5 p-4">
          <h2 className="font-extrabold app-text flex items-center gap-2 mb-3">
            <MapPin className="w-4 h-4 text-primary" />{ar ? 'فروع المتاجر' : 'Store branches'}
          </h2>
          <div className="space-y-3 text-sm">
            {Object.entries(STORE_META).map(([store, meta]) => (
              <div key={store} className="flex items-center justify-between gap-2">
                <div>
                  <p className="font-bold app-text">{ar ? meta.ar : store}</p>
                  <p className="text-xs text-secondary">{ar ? meta.note_ar : store}</p>
                </div>
                {meta.branches_ar ? (
                  <a href={meta.branches_ar} target="_blank" rel="noreferrer" className="text-xs font-bold text-primary flex items-center gap-1 shrink-0">
                    {ar ? 'عناوين الفروع' : 'Branch addresses'}<ExternalLink className="w-3 h-3" />
                  </a>
                ) : (
                  <span className="text-xs text-secondary shrink-0">{ar ? 'أونلاين فقط' : 'Online only'}</span>
                )}
              </div>
            ))}
          </div>
          <p className="text-[11px] text-secondary mt-3">
            {ar ? 'عناوين الفروع من صفحات المتاجر الرسمية.' : 'Branch addresses via the official store pages.'}
          </p>
        </div>
      </div>
    </div>
  )
}
