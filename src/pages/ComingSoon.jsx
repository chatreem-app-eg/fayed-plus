import { useNavigate } from 'react-router-dom'
import { ChevronRight, Clock } from 'lucide-react'
import { useApp } from '../hooks/useApp'
import { SOON_ITEMS } from '../lib/soon'

export default function ComingSoon() {
  const navigate = useNavigate()
  const { settings } = useApp()
  const ar = settings.lang !== 'en'
  const base = import.meta.env.BASE_URL || './'
  return (
    <div className="h-full overflow-y-auto pb-28">
      <div className="max-w-3xl mx-auto px-4 md:px-6 pt-4">
        <button onClick={() => navigate('/')} className="app-muted text-[11px] font-extrabold flex items-center gap-1 mb-3">
          <ChevronRight className="w-3.5 h-3.5" />
          {ar ? 'كل الأقسام' : 'All sections'}
        </button>
        <div className="flex items-center gap-3">
          <span className="w-14 h-14 rounded-2xl flex items-center justify-center text-white shadow-sm" style={{ background: 'linear-gradient(135deg,#8b5cf6,#6366f1)' }}>
            <Clock className="w-7 h-7" strokeWidth={1.9} />
          </span>
          <div>
            <h1 className="font-display font-extrabold app-text text-xl">{ar ? 'قريباً' : 'Coming soon'}</h1>
            <p className="app-muted text-[11px] font-bold mt-0.5">
              {SOON_ITEMS.length} {ar ? 'تشكيلات قادمة · لا أسعار ولا طلب بعد' : 'upcoming collections · no prices or ordering yet'}
            </p>
          </div>
        </div>

        <div className="mt-4 space-y-3">
          {SOON_ITEMS.map((i) => (
            <div key={i.id} className="rounded-3xl surface border app-line overflow-hidden">
              <div className="relative bg-white">
                <img src={`${base}${i.img}`} alt={ar ? i.ar : i.en} loading="lazy" className="w-full h-auto block" />
                <span className="absolute top-2.5 start-2.5 rounded-full px-3 py-1 text-[11px] font-extrabold text-white shadow" style={{ background: 'linear-gradient(135deg,#8b5cf6,#6366f1)' }}>
                  {ar ? 'قريباً' : 'Coming soon'}
                </span>
              </div>
              <div className="p-3">
                <p className="font-extrabold app-text text-[13px]">{ar ? i.ar : i.en}</p>
                <p className="text-[11px] text-secondary font-bold mt-0.5">{ar ? i.noteAr : i.noteEn}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
