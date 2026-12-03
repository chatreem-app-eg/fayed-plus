import { useEffect, useMemo, useRef, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Send } from 'lucide-react'
import { useLiveShared } from '../lib/useLive'
import { db } from '../lib/db'
import { useApp } from '../hooks/useApp'
import { formatPrice } from '../i18n'
import SmartImage from '../components/SmartImage'
import { readKey } from './Chats'

export default function ChatRoom() {
  const { convId: rawId } = useParams()
  const convId = decodeURIComponent(rawId || '')
  const { state } = useLocation()
  const navigate = useNavigate()
  const { settings, t, lang, userId } = useApp()

  const { data: sent } = useLiveShared('messages', { filters: { senderId: userId }, order: '-createdAt', limit: 200 })
  const { data: recv } = useLiveShared('messages', { filters: { recipientId: userId }, order: '-createdAt', limit: 200 })

  const [text, setText] = useState('')
  const [sending, setSending] = useState(false)
  const bottomRef = useRef(null)

  const isRtl = lang === 'ar'
  const BackIcon = isRtl ? ArrowRight : ArrowLeft

  const msgs = useMemo(() => {
    const all = [...(sent || []), ...(recv || [])].filter(m => m.convId === convId)
    return all.sort((a, b) => new Date(a.createdAt || 0) - new Date(b.createdAt || 0))
  }, [sent, recv, convId])

  // peer + listing: from navigation state, else derive from messages
  const peer = state?.peer || (() => {
    const m = msgs[msgs.length - 1]
    if (!m) return null
    return m.senderId === userId ? { id: m.recipientId, name: m.recipientName } : { id: m.senderId, name: m.senderName }
  })()
  const listing = state?.listing || (() => {
    const m = msgs[msgs.length - 1]
    if (!m) return null
    return { id: m.listingId, title: m.listingTitle, price: m.listingPrice, image: m.listingImage, country: m.listingCountry }
  })()

  // mark as read
  useEffect(() => {
    try { localStorage.setItem(readKey(convId), String(Date.now())) } catch { /* ignore */ }
  }, [convId, msgs.length])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [msgs.length])

  const send = async () => {
    const body = text.trim()
    if (!body || !peer?.id || sending) return
    setSending(true)
    setText('')
    try {
      await db.insertShared('messages', {
        convId,
        senderId: userId,
        senderName: settings.name,
        recipientId: peer.id,
        recipientName: peer.name || '',
        text: body,
        listingId: listing?.id || '',
        listingTitle: listing?.title || '',
        listingPrice: listing?.price ?? '',
        listingImage: listing?.image || '',
        listingCountry: listing?.country || settings.country,
      })
    } catch {
      setText(body)
      alert(t('errorGeneric'))
    }
    setSending(false)
  }

  return (
    <div className="h-full flex flex-col">
      {/* header */}
      <div className="shrink-0 surface border-b app-line px-4 pt-[calc(env(safe-area-inset-top,0px)+0.75rem)] pb-3 z-20">
        <div className="max-w-3xl mx-auto flex items-center gap-3">
          <button onClick={() => navigate('/chats')} className="w-10 h-10 rounded-full surface-2 flex items-center justify-center app-text hover:bg-primary/10 transition-colors">
            <BackIcon className="w-5 h-5" />
          </button>
          <div className="w-10 h-10 rounded-full hero-grad text-white flex items-center justify-center font-display font-extrabold shrink-0">
            {(peer?.name || '؟')[0]}
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-display font-extrabold app-text text-sm line-clamp-1">{peer?.name || t('chatsTitle')}</p>
            {listing?.title && <p className="app-muted text-[11px] line-clamp-1">🏷️ {listing.title}</p>}
          </div>
        </div>
        {listing?.id && (
          <button
            onClick={() => navigate(`/listing/${listing.id}`)}
            className="max-w-3xl mx-auto w-full mt-2.5 surface-2 rounded-xl p-2 flex items-center gap-2.5 hover:bg-primary/10 transition-colors text-start"
          >
            <SmartImage src={listing.image} label="" className="w-10 h-10 rounded-lg shrink-0" />
            <span className="flex-1 min-w-0">
              <span className="block app-text text-xs font-bold line-clamp-1">{listing.title}</span>
              {listing.price != null && listing.price !== '' && (
                <span className="block text-primary text-xs font-extrabold">{formatPrice(listing.price, listing.country || settings.country, lang)}</span>
              )}
            </span>
            <span className="app-muted text-[10px] shrink-0">↗</span>
          </button>
        )}
      </div>

      {/* messages */}
      <div className="flex-1 min-h-0 overflow-y-auto px-4 py-4">
        <div className="max-w-3xl mx-auto flex flex-col gap-2">
          {msgs.length === 0 && (
            <div className="text-center py-14 pop">
              <div className="text-5xl mb-3">🤝</div>
              <p className="app-muted text-sm font-bold">
                {lang === 'ar' ? 'ابدأ المحادثة — تفاوض على السعر أو اسأل عن المنتج' : 'Start the conversation — negotiate the price or ask about the product'}
              </p>
            </div>
          )}
          {msgs.map((m, i) => {
            const mine = m.senderId === userId
            const prev = msgs[i - 1]
            const showTime = !prev || prev.senderId !== m.senderId ||
              (new Date(m.createdAt) - new Date(prev.createdAt)) > 5 * 60000
            return (
              <div key={m.id} className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}>
                {showTime && (
                  <span className="app-muted text-[10px] my-1.5 self-center">
                    {new Date(m.createdAt).toLocaleString(lang === 'ar' ? 'ar' : 'en', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                  </span>
                )}
                <div
                  className={`pop max-w-[78%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed shadow-sm ${mine
                    ? 'hero-grad text-white rounded-ee-sm'
                    : 'surface border app-line app-text rounded-ss-sm'}`}
                >
                  {m.text}
                </div>
              </div>
            )
          })}
          <div ref={bottomRef} />
        </div>
      </div>

      {/* composer */}
      <div className="shrink-0 surface border-t app-line px-4 py-2.5 pb-[calc(env(safe-area-inset-bottom,0px)+0.6rem)] z-20">
        <div className="max-w-3xl mx-auto flex items-end gap-2">
          <textarea
            value={text}
            onChange={e => setText(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() } }}
            placeholder={t('typeMessage')}
            rows={1}
            className="flex-1 surface-2 rounded-2xl px-4 py-3 text-sm app-text outline-none resize-none max-h-28 focus:ring-2 focus:ring-primary/40 transition-all"
          />
          <button
            onClick={send}
            disabled={!text.trim() || sending || !peer?.id}
            className="w-12 h-12 shrink-0 hero-grad text-white rounded-2xl flex items-center justify-center shadow-lg active:scale-90 transition-transform disabled:opacity-40"
          >
            {sending ? <div className="w-5 h-5 rounded-full border-2 border-white border-t-transparent animate-spin" />
              : <Send className={`w-5 h-5 ${isRtl ? '-scale-x-100' : ''}`} />}
          </button>
        </div>
      </div>
    </div>
  )
}
