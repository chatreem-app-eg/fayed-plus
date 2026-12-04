import { useState } from 'react'
import { Shirt } from 'lucide-react'
import { CLOTHING_SUBS, CLOTHING_ITEMS } from '../lib/clothing'

export function clothingMatches(needle) {
  const n = (needle || '').trim().toLowerCase()
  if (!n) return CLOTHING_ITEMS
  return CLOTHING_ITEMS.filter((i) =>
    [i.ar, i.en, i.colorAr, i.colorEn, i.note_ar, i.note_en].join(' ').toLowerCase().includes(n))
}

export default function ClothingCatalog({ ar, needle }) {
  const [sub, setSub] = useState('all')
  const base = import.meta.env.BASE_URL || './'
  const rows = clothingMatches(needle).filter((i) => sub === 'all' || i.sub === sub)
  const countOf = (id) => clothingMatches(needle).filter((i) => id === 'all' || i.sub === id).length
  const chips = [{ id: 'all', ar: 'الكل', en: 'All' }, ...CLOTHING_SUBS]

  return (
    <div className="mt-4">
      <h2 className="font-display font-extrabold app-text text-sm mb-2 flex items-center gap-1">
        <Shirt className="w-4 h-4 text-primary" />
        {ar ? 'تشكيلة الملابس' : 'Clothing collection'}
        <span className="text-primary">({countOf('all')})</span>
      </h2>
      <div className="flex gap-2 mb-3 overflow-x-auto pb-1">
        {chips.map((c) => (
          <button key={c.id} onClick={() => setSub(c.id)}
            className={`shrink-0 rounded-full px-3.5 py-1.5 text-[12px] font-extrabold border transition-colors ${sub === c.id ? 'bg-primary text-white border-primary' : 'surface app-line app-text'}`}>
            {ar ? c.ar : c.en} <span className="opacity-70">{countOf(c.id)}</span>
          </button>
        ))}
      </div>
      {rows.length === 0 ? (
        <p className="app-muted text-[11px] font-bold text-center py-4">{ar ? 'لا نتائج' : 'No results'}</p>
      ) : (
        <div className="grid grid-cols-2 gap-2.5">
          {rows.map((i) => (
            <div key={i.id} className="rounded-2xl surface border app-line overflow-hidden">
              <div className="bg-white aspect-[3/4] overflow-hidden">
                <img src={`${base}${i.img}`} alt={ar ? i.ar : i.en} loading="lazy" className="w-full h-full object-cover" />
              </div>
              <div className="p-2.5">
                <p className="font-extrabold app-text text-[12px] leading-snug">{ar ? i.ar : i.en}</p>
                <p className="text-[11px] text-secondary font-bold mt-0.5">{ar ? i.colorAr : i.colorEn} · {ar ? i.note_ar : i.note_en}</p>
                <p className="mt-1.5 text-[11px] font-extrabold text-primary">{i.price ? `${i.price} ${ar ? 'ج.م' : 'EGP'}` : (ar ? 'السعر عند الطلب' : 'Price on request')}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
