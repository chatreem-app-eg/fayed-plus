import { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { MessageCircle } from 'lucide-react'
import { useLiveShared } from '../lib/useLive'
import { useApp } from '../hooks/useApp'
import { formatPrice } from '../i18n'
import SmartImage from '../components/SmartImage'

export function readKey(convId) { return `fayed_read_${convId}` }

export default function Chats() {
  const { settings, t, lang, userId } = useApp()
  const navigate = useNavigate()

  const { data: sent, loading: l1 } = useLiveShared('messages', { filters: { senderId: userId }, order: '-createdAt', limit: 200 })
  const { data: recv, loading: l2 } = useLiveShared('messages', { filters: { recipientId: userId }, order: '-createdAt', limit: 200 })

  const convs = useMemo(() => {
    const all = [...(sent || []), ...(recv || [])]
    const byConv = new Map()
    for (const m of all) {
      if (!m.convId) continue
      const prev = byConv.get(m.convId)
      const cur = new Date(m.createdAt || 0).getTime()
      if (!prev || cur > new Date(prev.last.createdAt || 0).getTime()) {
        byConv.set(m.convId, { last: m, count: (prev?.count || 0) + 1 })
      } else {
        prev.count += 1
      }
    }
    return [...byConv.entries()]
      .map(([convId, { last, count }]) => {
        const peerId = last.senderId === userId ? last.recipientId : last.senderId
        const peerName = last.senderId === userId ? last.recipientName : last.senderName
        let unread = false
        try {
          const lr = localStorage.getItem(readKey(convId))
          unread = last.senderId !== userId && (!lr || new Date(last.createdAt).getTime() > Number(lr))
        } catch { /* ignore */ }
        return { convId, last, count, peerId, peerName, unread }
      })
      .sort((a, b) => new Date(b.last.createdAt || 0) - new Date(a.last.createdAt || 0))
  }, [sent, recv, userId])

  const loading = l1 || l2

  return (
    <div className="h-full overflow-y-auto">
      <div className="max-w-3xl mx-auto w-full px-4 md:px-8 pt-5 pb-28 md:pb-10">
        <h1 className="font-display text-2xl font-extrabold app-text rise mb-4">💬 {t('chatsTitle')}</h1>

        {loading ? (
          <div className="space-y-3">
            {[...Array(3)].map((_, i) => <div key={i} className="surface rounded-2xl border app-line h-20 animate-pulse" />)}
          </div>
        ) : convs.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center gap-3 pop">
            <div className="w-20 h-20 rounded-full surface-2 flex items-center justify-center">
              <MessageCircle className="w-9 h-9 app-muted" />
            </div>
            <h3 className="font-display font-extrabold text-lg app-text">{t('noChats')}</h3>
            <p className="app-muted text-sm max-w-xs">{t('noChatsHint')}</p>
            <button onClick={() => navigate('/')} className="mt-2 hero-grad text-white font-bold rounded-2xl px-6 py-3 shadow-lg active:scale-95 transition-transform">
              {t('tabHome')}
            </button>
          </div>
        ) : (
          <div className="space-y-2.5">
            {convs.map((c, i) => (
              <button
                key={c.convId}
                onClick={() => navigate(`/chat/${encodeURIComponent(c.convId)}`, {
                  state: {
                    peer: { id: c.peerId, name: c.peerName },
                    listing: { id: c.last.listingId, title: c.last.listingTitle, price: c.last.listingPrice, image: c.last.listingImage, country: c.last.listingCountry },
                  },
                })}
                className="rise w-full surface rounded-2xl border app-line p-3 flex items-center gap-3 hover:border-primary/40 hover:shadow transition-all text-start"
                style={{ animationDelay: `${Math.min(i, 8) * 45}ms` }}
              >
                <div className="relative shrink-0">
                  <SmartImage src={c.last.listingImage} label="" className="w-14 h-14 rounded-xl" />
                  {c.unread && <span className="absolute -top-1 -end-1 w-3.5 h-3.5 rounded-full bg-secondary border-2 surface" />}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <p className={`text-sm line-clamp-1 ${c.unread ? 'font-extrabold app-text' : 'font-bold app-text'}`}>{c.peerName || '—'}</p>
                    <span className="app-muted text-[10px] shrink-0">
                      {new Date(c.last.createdAt).toLocaleDateString(lang === 'ar' ? 'ar' : 'en', { day: 'numeric', month: 'short' })}
                    </span>
                  </div>
                  <p className={`text-xs line-clamp-1 mt-0.5 ${c.unread ? 'app-text font-bold' : 'app-muted'}`}>
                    {c.last.senderId === userId && t('youPrefix')}{c.last.text}
                  </p>
                  <p className="text-[10px] app-muted line-clamp-1 mt-0.5 flex items-center gap-1">
                    🏷️ {c.last.listingTitle || ''}
                    {c.last.listingPrice != null && c.last.listingPrice !== '' && (
                      <span className="text-primary font-bold">· {formatPrice(c.last.listingPrice, c.last.listingCountry || settings.country, lang)}</span>
                    )}
                  </p>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
