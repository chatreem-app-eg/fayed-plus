import { useEffect, useMemo, useState } from 'react'
import { Link, useParams, useNavigate } from 'react-router-dom'
import {
  ArrowRight, ExternalLink, Store, Sparkles, TrendingDown, Info, RefreshCw, MapPin, Package,
} from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useApp } from '../hooks/useApp'
import { groupRows, unitPriceText, sizeAr, fmtDate, STORE_META, countryOfStore, currencyOf } from '../lib/market'

const FIELDS =
  'query_key,label_ar,category_key,category_ar,store,name,price,old_price,url,image,brand,size_text,size_value,size_unit,unit_price,unit_basis,fetched_at'

export default function ProductDetail() {
  const { country = 'EG', cat, grp } = useParams()
  const key = `${cat}/${grp}`
  const { lang } = useApp()
  const ar = lang !== 'en'
  const nav = useNavigate()
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let alive = true
    setLoading(true)
    supabase
      .from('market_prices')
      .select(FIELDS)
      .eq('query_key', key)
      .then(({ data }) => {
        if (!alive) return
        setRows((data || []).filter((r) => countryOfStore(r.store) === country))
        setLoading(false)
      })
    return () => {
      alive = false
    }
  }, [key])

  const group = useMemo(() => (rows.length ? groupRows(rows)[0] : null), [rows])
  const cur = currencyOf(country, ar)

  if (loading) {
    return <p className="text-center text-secondary py-16">{ar ? 'جاري التحميل…' : 'Loading…'}</p>
  }
  if (!group) {
    return (
      <div className="text-center py-16 px-6">
        <p className="app-text font-bold">{ar ? 'المنتج غير موجود' : 'Product not found'}</p>
        <Link to="/prices" className="text-primary text-sm font-bold mt-2 inline-block">
          {ar ? 'رجوع إلى الأسعار' : 'Back to prices'}
        </Link>
      </div>
    )
  }

  const best = group.bestUnit || group.cheapest
  const cheapest = group.cheapest
  const stores = [...new Set(group.items.map((i) => i.store))]

  return (
    <div className="h-full overflow-y-auto pb-28">
      <div className="max-w-3xl mx-auto px-4 pt-3 space-y-4">
        <button
          onClick={() => (window.history.length > 1 ? nav(-1) : nav('/prices'))}
          className="flex items-center gap-1 text-sm font-bold text-secondary hover:text-primary"
        >
          <ArrowRight className="w-4 h-4 rtl:rotate-180" />
          {ar ? 'الأسعار' : 'Prices'}
        </button>

        <div className="rounded-2xl card-bg border border-black/5 shadow-sm p-4 flex gap-4">
          <div className="w-28 h-28 shrink-0 bg-white rounded-xl flex items-center justify-center p-2 border border-black/5">
            {group.image ? (
              <img src={group.image} alt={group.label_ar} className="max-h-full max-w-full object-contain" />
            ) : (
              <Package className="w-8 h-8 text-secondary/40" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-bold text-secondary">{group.category_ar}</p>
            <h1 className="text-lg font-extrabold app-text leading-tight">{group.label_ar}</h1>
            <p className="text-xs text-secondary mt-1 leading-5" dir="ltr">
              {best.name}
            </p>
            <div className="flex flex-wrap gap-1.5 mt-2">
              {sizeAr(best) && (
                <span className="text-[10px] font-extrabold bg-primary/10 text-primary rounded-full px-2 py-0.5">
                  {sizeAr(best)}
                </span>
              )}
              {best.brand && (
                <span className="text-[10px] font-extrabold surface-2 app-text rounded-full px-2 py-0.5">{best.brand}</span>
              )}
              <span className="text-[10px] font-extrabold surface-2 app-text rounded-full px-2 py-0.5 flex items-center gap-1">
                <Store className="w-2.5 h-2.5" />
                {stores.length} {ar ? 'متجر' : 'store(s)'}
              </span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-2xl bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200/60 p-3">
            <p className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300 flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5" />
              {ar ? 'أفضل قيمة (سعر الوحدة)' : 'Best value (unit price)'}
            </p>
            <p className="font-extrabold text-emerald-800 dark:text-emerald-200 text-sm mt-1">
              {best.unit_price ? unitPriceText(best, ar ? 'ar' : 'en') : `${best.price} ${ar ? 'ج.م' : 'EGP'}`}
            </p>
            <p className="text-[11px] text-emerald-700/80 dark:text-emerald-300/80 truncate">
              {ar ? STORE_META[best.store]?.ar || best.store : best.store} · {best.price} {ar ? 'ج.م' : 'EGP'}
            </p>
          </div>
          <div className="rounded-2xl card-bg border border-black/5 p-3">
            <p className="text-[11px] font-bold text-secondary flex items-center gap-1">
              <TrendingDown className="w-3.5 h-3.5" />
              {ar ? 'أرخص سعر' : 'Lowest price'}
            </p>
            <p className="font-extrabold app-text text-sm mt-1">
              {cheapest.price} {ar ? 'ج.م' : 'EGP'}
            </p>
            <p className="text-[11px] text-secondary truncate">
              {ar ? STORE_META[cheapest.store]?.ar || cheapest.store : cheapest.store}
              {cheapest.old_price && cheapest.old_price > cheapest.price
                ? ` · ${ar ? 'قبل الخصم' : 'was'} ${cheapest.old_price}`
                : ''}
            </p>
          </div>
        </div>

        <div className="rounded-2xl card-bg border border-black/5 shadow-sm overflow-hidden">
          <div className="px-4 py-3 border-b border-black/5 flex items-center justify-between">
            <h2 className="font-extrabold app-text text-sm">{ar ? 'الأسعار في المتاجر' : 'Prices by store'}</h2>
            <span className="text-[11px] text-secondary">
              {ar ? 'مرتبة بسعر الوحدة' : 'sorted by unit price'}
            </span>
          </div>
          <div className="divide-y divide-black/5">
            {group.items.map((r, i) => {
              const isBest = best && r.url === best.url
              const meta = STORE_META[r.store] || {}
              return (
                <div key={r.url || i} className={`px-4 py-3 flex items-start gap-3 ${isBest ? 'bg-emerald-50/70 dark:bg-emerald-900/10' : ''}`}>
                  <div className="w-10 h-10 shrink-0 bg-white rounded-lg border border-black/5 flex items-center justify-center p-1">
                    {r.image ? <img src={r.image} alt="" className="max-h-full max-w-full object-contain" /> : null}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-bold text-xs app-text">{ar ? meta.ar || r.store : r.store}</span>
                      {isBest && (
                        <span className="text-[9px] font-extrabold bg-emerald-600 text-white rounded-full px-1.5 py-0.5 flex items-center gap-0.5">
                          <Sparkles className="w-2.5 h-2.5" />
                          {ar ? 'أفضل قيمة' : 'Best value'}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-secondary mt-0.5 line-clamp-2" dir="ltr">
                      {r.name}
                    </p>
                    <p className="text-[11px] text-secondary mt-0.5">
                      {sizeAr(r) && <span className="font-bold">{sizeAr(r)}</span>}
                      {r.unit_price && r.unit_basis === group.basis ? ` · ${unitPriceText(r, ar ? 'ar' : 'en')}` : ''}
                    </p>
                  </div>
                  <div className="text-left shrink-0">
                    <p className="font-extrabold text-primary text-sm">
                      {r.price} <span className="text-[10px] font-bold">{cur}</span>
                    </p>
                    {r.old_price && r.old_price > r.price && (
                      <p className="text-[10px] text-secondary line-through">
                        {r.old_price}
                      </p>
                    )}
                    {r.url && (
                      <a href={r.url} target="_blank" rel="noreferrer" className="text-secondary hover:text-primary inline-block mt-1" aria-label="open">
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        <div className="rounded-2xl card-bg border border-black/5 p-4">
          <h2 className="font-extrabold app-text text-sm mb-3 flex items-center gap-2">
            <Info className="w-4 h-4 text-primary" />
            {ar ? 'تفاصيل المنتج' : 'Product details'}
          </h2>
          <dl className="grid grid-cols-2 gap-y-2 text-xs">
            <Row label={ar ? 'النوع' : 'Type'} value={group.label_ar} />
            <Row label={ar ? 'القسم' : 'Category'} value={group.category_ar} />
            <Row label={ar ? 'الحجم / العبوة' : 'Size / pack'} value={sizeAr(best) || (ar ? 'غير محدد' : 'n/a')} />
            <Row label={ar ? 'العلامة التجارية' : 'Brand'} value={best.brand || (ar ? 'غير محدد' : 'n/a')} />
            <Row label={ar ? 'عدد المتاجر' : 'Stores'} value={String(stores.length)} />
            <Row label={ar ? 'عدد العروض' : 'Offers'} value={String(group.items.length)} />
            <Row label={ar ? 'سعر الوحدة' : 'Unit price'} value={unitPriceText(best, ar ? 'ar' : 'en') || (ar ? 'غير متاح' : 'n/a')} />
            <Row label={ar ? 'آخر تحديث' : 'Updated'} value={fmtDate(group.lastSeen, ar ? 'ar' : 'en')} />
          </dl>
          <p className="text-[11px] text-secondary mt-3 leading-5">
            {ar
              ? 'الاسم بالعربية هو نوع المنتج وحجمه، والاسم الإنجليزي هو اسم المنتج كما هو في صفحة المتجر. الصورة من صفحة المتجر الرسمية.'
              : 'The Arabic name is the product type and size; the English line is the product name exactly as the store lists it. The image comes from the official store page.'}
          </p>
        </div>

        <div className="rounded-2xl card-bg border border-black/5 p-4">
          <h2 className="font-extrabold app-text text-sm mb-2 flex items-center gap-2">
            <MapPin className="w-4 h-4 text-primary" />
            {ar ? 'المتاجر والفروع' : 'Stores & branches'}
          </h2>
          <div className="space-y-2">
            {stores.map((s) => {
              const meta = STORE_META[s] || {}
              return (
                <div key={s} className="flex items-center justify-between gap-2 text-xs">
                  <div>
                    <p className="font-bold app-text">{ar ? meta.ar || s : s}</p>
                    <p className="text-secondary">{meta.note_ar || ''}</p>
                  </div>
                  {meta.branches_ar ? (
                    <a href={meta.branches_ar} target="_blank" rel="noreferrer" className="font-bold text-primary flex items-center gap-1 shrink-0">
                      {ar ? 'عناوين الفروع' : 'Branches'}
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  ) : (
                    <span className="text-secondary shrink-0">{ar ? 'أونلاين فقط' : 'Online only'}</span>
                  )}
                </div>
              )
            })}
          </div>
        </div>

        <p className="text-[11px] text-secondary text-center flex items-center justify-center gap-1">
          <RefreshCw className="w-3 h-3" />
          {ar ? 'التحديث تلقائي كل 6 ساعات — السعر النهائي عند المتجر' : 'Updated every 6 hours — store price is final'}
        </p>
      </div>
    </div>
  )
}

function Row({ label, value }) {
  return (
    <>
      <dt className="text-secondary">{label}</dt>
      <dd className="app-text font-bold truncate">{value}</dd>
    </>
  )
}
