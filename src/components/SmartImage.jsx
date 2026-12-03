import { useState } from 'react'
import { ImageIcon } from 'lucide-react'

// Image with loading + graceful fallback (tinted panel with icon/label)
export default function SmartImage({ src, alt, className = '', label = '', imgClass = '' }) {
  const [state, setState] = useState(src ? 'loading' : 'empty')

  if (!src || state === 'error') {
    return (
      <div className={`${className} surface-2 flex flex-col items-center justify-center gap-1`}>
        <ImageIcon className="w-7 h-7 app-muted opacity-60" />
        {label && <span className="text-[11px] app-muted px-2 text-center line-clamp-1">{label}</span>}
      </div>
    )
  }

  return (
    <div className={`${className} relative overflow-hidden`}>
      {state === 'loading' && (
        <div className="absolute inset-0 surface-2 animate-pulse flex items-center justify-center">
          <div className="w-6 h-6 rounded-full border-2 border-primary border-t-transparent animate-spin" />
        </div>
      )}
      <img
        src={src}
        alt={alt || label}
        loading="lazy"
        onLoad={() => setState('done')}
        onError={() => setState('error')}
        className={`${imgClass} w-full h-full object-cover transition-opacity duration-300 ${state === 'done' ? 'opacity-100' : 'opacity-0'}`}
      />
    </div>
  )
}
