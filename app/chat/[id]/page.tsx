// app/chat/[id]/page.tsx
'use client'

import { useEffect, useRef, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { useSession } from 'next-auth/react'
import EmojiPicker from '@/components/ui/EmojiPicker'
import { getGhost } from '@/app/components/ThemeController'

type Seen = { userId: string; seenAt: string }
type Reaction = { emoji: string; userId: string }
type Parent = { id: string; content: string | null; authorId: string; mediaUrl?: string | null; mediaType?: string | null }
type Msg = {
  id: string
  content: string
  authorId: string
  createdAt: string
  expiresAt?: string | null
  type?: 'USER' | 'SYSTEM'
  mediaUrl?: string | null
  mediaType?: string | null
  mediaSize?: number | null
  seen?: Seen[]
  parentId?: string | null
  parent?: Parent | null
  reactions?: Reaction[]
}
type Group = { id: string; name: string; nameForMe: string; isChannel: boolean }

const TTL_PRESETS = [
  { s: 5, label: '5s' }, { s: 10, label: '10s' }, { s: 30, label: '30s' },
  { s: 60, label: '1m' }, { s: 300, label: '5m' }, { s: 600, label: '10m' },
  { s: 900, label: '15m' }, { s: 1800, label: '30m' },
  { s: 3600, label: '1h' }, { s: 7200, label: '2h' }, { s: 18000, label: '5h' }, { s: 43200, label: '12h' },
  { s: 86400, label: '1d' }, { s: 604800, label: '1w' }, { s: 2592000, label: '1m' },
  { s: 0, label: 'Vypnout' },
] as const

export default function ChatRoom() {
  const { id: groupId } = useParams() as { id: string }
  const { data } = useSession()
  const myId = (data as any)?.user?.id as string | undefined
  const r = useRouter()

  const [messages, setMessages] = useState<Msg[]>([])
  const [input, setInput] = useState('')
  const [g, setG] = useState<Group | null>(null)
  const [typingUsers, setTypingUsers] = useState<string[]>([])
  const [onlineUsers, setOnlineUsers] = useState<string[]>([])
  const [replyTo, setReplyTo] = useState<Msg | null>(null)

  const [pickerFor, setPickerFor] = useState<string | null>(null)

  const [translateOn, setTranslateOn] = useState(false)
  const [targetLang, setTargetLang] = useState<'cs'|'en'|'de'|'es'>('cs')
  const [translated, setTranslated] = useState<Record<string,string>>({}) // cache per messageId

  const feedRef = useRef<HTMLDivElement>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const seenSentRef = useRef<Set<string>>(new Set())

  const ghost = getGhost()

  useEffect(() => {
    fetch(`/api/groups/${groupId}`).then(async (res) => {
      if (res.ok) setG((await res.json()).group)
    })
  }, [groupId])

  async function loadHistory() {
    try {
      const res = await fetch(`/api/messages?groupId=${groupId}`, { cache: 'no-store' })
      if (!res.ok) return
      const j = await res.json()
      setMessages(j.messages || [])
    } catch {}
  }

  useEffect(() => {
    loadHistory().then(() => {
      const es = new EventSource(`/api/chat/stream?groupId=${groupId}`)
      es.onmessage = (ev) => {
        try {
          const data = JSON.parse(ev.data)
          if (data?.type === 'message:new') {
            setMessages((m) => [...m, data.message])
          }
        } catch {}
      }
      const int = setInterval(loadHistory, 8000)
      return () => { clearInterval(int); es.close() }
    })
  }, [groupId])

  // autoscroll
  useEffect(() => {
    feedRef.current?.scrollTo({ top: feedRef.current.scrollHeight, behavior: 'smooth' })
  }, [messages.length])

  // mark seen (stealth—ghost = nic neposílej)
  useEffect(() => {
    const root = feedRef.current
    if (!root) return
    const obs = new IntersectionObserver((entries) => {
      const ids: string[] = []
      entries.forEach(e => {
        const el = e.target as HTMLElement
        const mid = el.dataset.mid
        const author = el.dataset.author
        if (e.isIntersecting && mid && author && author !== myId && !seenSentRef.current.has(mid)) {
          if (!ghost) ids.push(mid)
          seenSentRef.current.add(mid)
        }
      })
      if (ids.length) {
        fetch('/api/messages/seen', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ messageIds: ids })
        }).catch(()=>{})
      }
    }, { root, threshold: 0.6 })

    const msgEls = root.querySelectorAll<HTMLElement>('[data-mid]')
    msgEls.forEach(el => obs.observe(el))
    return () => obs.disconnect()
  }, [messages, myId, ghost])

  // presence heartbeat (stealth—ghost = nic neposílej)
  useEffect(() => {
    if (ghost) return
    let stop = false
    const tick = async () => {
      try { await fetch('/api/presence', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ groupId }) }) } catch {}
      try {
        const res = await fetch(`/api/presence?groupId=${groupId}`, { cache: 'no-store' })
        if (res.ok) {
          const j = await res.json()
          setTypingUsers(j.typing || [])
          setOnlineUsers(j.online || [])
        }
      } catch {}
      if (!stop) setTimeout(tick, 10000)
    }
    tick()
    return () => { stop = true }
  }, [groupId, ghost])

  function sendTyping() {
    if (ghost) return
    fetch('/api/presence', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ groupId, typing:true }) }).catch(()=>{})
  }

  function statusIcon(m: Msg) {
    const isTemp = m.id.startsWith('temp-')
    if (isTemp) return '⚠️'
    const othersSaw = (m.seen || []).some(s => s.userId !== myId)
    return othersSaw ? '👁' : '✔✔'
  }

  async function sendText() {
    const content = input.trim()
    if (!content) return
    setInput('')
    setMessages((m) => [...m, { id: 'temp-' + Date.now(), content, authorId: myId ?? 'me', createdAt: new Date().toISOString(), parentId: replyTo?.id || null }])
    try {
      await fetch('/api/messages', {
        method:'POST', headers:{ 'Content-Type':'application/json' },
        body: JSON.stringify({ groupId, content, parentId: replyTo?.id || undefined }),
      })
    } catch {}
    setReplyTo(null)
  }

  async function sendFile(file: File) {
    try {
      const fd = new FormData()
      fd.append('file', file)
      const up = await fetch('/api/upload', { method: 'POST', body: fd })
      if (!up.ok) { alert('Upload selhal'); return }
      const info = await up.json()
      setMessages((m) => [...m, {
        id: 'temp-' + Date.now(),
        content: '',
        authorId: myId ?? 'me',
        createdAt: new Date().toISOString(),
        mediaUrl: info.url, mediaType: info.mediaType, mediaSize: info.mediaSize,
        parentId: replyTo?.id || null
      }])
      await fetch('/api/messages', {
        method:'POST', headers:{ 'Content-Type':'application/json' },
        body: JSON.stringify({ groupId, mediaUrl: info.url, mediaType: info.mediaType, mediaSize: info.mediaSize, parentId: replyTo?.id || undefined }),
      })
    } catch {}
    setReplyTo(null)
    if (fileRef.current) fileRef.current.value = ''
  }

  async function setTTL(seconds: number) {
    const res = await fetch(`/api/groups/${groupId}/ttl`, {
      method:'POST', headers:{ 'Content-Type':'application/json' },
      body: JSON.stringify({ seconds }),
    })
    if (!res.ok) alert('Nepodařilo se nastavit časovač')
  }

  // ⇄ Překlad jedné zprávy (lazy + cache)
  async function translateOne(mid: string, text: string) {
    try {
      const res = await fetch('/api/translate', {
        method:'POST', headers:{ 'Content-Type':'application/json' },
        body: JSON.stringify({ text, target: targetLang })
      })
      const j = await res.json()
      setTranslated(prev => ({ ...prev, [mid]: j.translated ?? text }))
    } catch {
      setTranslated(prev => ({ ...prev, [mid]: text }))
    }
  }

  // zobrazovaný text (překlad/cached)
  function displayText(m: Msg) {
    if (!translateOn) return m.content
    const cached = translated[m.id]
    if (cached) return cached
    // popros o překlad asynchronně, jakmile je zpráva ve feedu
    if (m.content) translateOne(m.id, m.content)
    return '…'
  }

  // toggle reakce
  async function toggleReaction(messageId: string, emoji: string) {
    await fetch(`/api/messages/${messageId}/reactions`, {
      method: 'POST', headers:{ 'Content-Type':'application/json' },
      body: JSON.stringify({ emoji })
    })
    // rychlý refresh reakcí (můžeš optimalizovat na místě)
    loadHistory()
  }

  async function deleteMessage(messageId: string) {
    if (!confirm('Smazat zprávu?')) return
    await fetch(`/api/messages/${messageId}`, { method:'DELETE' })
    loadHistory()
  }

  return (
    <main className="min-h-dvh text-white flex flex-col items-center">
      <div className="w-full max-w-[480px] flex flex-col h-dvh">
        {/* header */}
        <div className="sticky top-0 z-10 bg-black/80 backdrop-blur border-b border-zinc-800 px-3 py-2 flex items-center gap-3">
          <button onClick={() => r.push('/chat')} className="px-3 py-1.5 rounded border border-zinc-700 hover:border-[var(--rgsgold)] text-sm">← Zpět</button>
          <div className="text-sm text-zinc-400">{g?.isChannel ? 'Veřejné' : 'Soukromé'}</div>
          <div className="font-medium truncate">{g?.nameForMe ?? g?.name ?? 'Room'}</div>

          {/* Translate toggle */}
          <div className="ml-auto flex items-center gap-2">
            <select
              value={targetLang}
              onChange={(e)=> setTargetLang(e.target.value as any)}
              className="text-xs bg-black/40 border border-zinc-700 rounded px-2 py-1"
              title="Jazyk překladu"
            >
              <option value="cs">CS</option>
              <option value="en">EN</option>
              <option value="de">DE</option>
              <option value="es">ES</option>
            </select>
            <button
              onClick={()=> setTranslateOn(v => !v)}
              className={`px-2 py-1 text-xs rounded border ${translateOn ? 'border-[var(--rgsgold)] text-[var(--rgsgold)]' : 'border-zinc-700 text-zinc-400'}`}
              title="Překladač on/off"
            >
              A↔︎
            </button>
          </div>

          {/* 🔥 preset */}
          <div className="relative ml-2">
            <details className="group">
              <summary className="list-none cursor-pointer px-3 py-1.5 rounded border border-zinc-700 hover:border-[var(--rgsgold)] text-sm select-none">
                🔥
              </summary>
              <div className="absolute right-0 mt-1 min-w-[180px] rounded-xl border border-zinc-800 bg-zinc-950/95 text-sm backdrop-blur shadow-xl z-50 p-1">
                {TTL_PRESETS.map((p) => (
                  <button key={p.s} className="w-full text-left px-3 py-2 hover:bg-zinc-900 rounded-lg" onClick={() => setTTL(p.s)}>
                    {p.label}
                  </button>
                ))}
              </div>
            </details>
          </div>
        </div>

        {/* messages */}
        <div ref={feedRef} className="flex-1 overflow-y-auto px-3 py-2 space-y-3">
          {messages.length === 0 ? (
            <p className="text-zinc-500">Žádné zprávy. Napiš první…</p>
          ) : (
            messages.map((m) => {
              const mine = myId && m.authorId === myId
              const isSystem = m.type === 'SYSTEM'

              // agregace reakcí (emoji -> count)
              const reactionMap = (m.reactions || []).reduce((acc: Record<string, number>, r) => {
                acc[r.emoji] = (acc[r.emoji] || 0) + 1
                return acc
              }, {})

              return (
                <div key={m.id} data-mid={m.id} data-author={m.authorId} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[75%] rounded-2xl px-3 py-2 text-sm border ${
                    isSystem ? 'bg-zinc-800 text-zinc-200 border-zinc-700'
                             : mine ? 'bg-[var(--rgsgold)] text-black border-[var(--rgsgold)]'
                                    : 'bg-zinc-900 text-zinc-100 border-zinc-800'
                  }`}>
                    {/* reply preview */}
                    {m.parent && (
                      <div className="mb-1 text-[12px] px-2 py-1 rounded border border-zinc-700 bg-zinc-800/60">
                        {m.parent.mediaUrl
                          ? (m.parent.mediaType?.startsWith('image') ? '📷 obrázek' : '📎 příloha')
                          : (m.parent.content || '').slice(0, 120)}
                      </div>
                    )}

                    <div className="opacity-60 text-[10px] mb-0.5 flex gap-2 items-center">
                      <span>{new Date(m.createdAt).toLocaleTimeString()}</span>
                      {m.expiresAt && <span>• mizí v {new Date(m.expiresAt).toLocaleTimeString()}</span>}
                      {isSystem ? <span>• systém</span> : <span>{statusIcon(m)}</span>}
                    </div>

                    {/* text vs media */}
                    {m.mediaUrl ? (
                      m.mediaType?.startsWith('image') ? (
                        <img src={m.mediaUrl} alt="image" className="rounded-lg max-w-full h-auto" />
                      ) : m.mediaType?.startsWith('video') ? (
                        <video src={m.mediaUrl} controls className="rounded-lg max-w-full h-auto" />
                      ) : (
                        <a href={m.mediaUrl} target="_blank" rel="noreferrer" className="underline">📎 Příloha</a>
                      )
                    ) : (
                      <div>{displayText(m)}</div>
                    )}

                    {/* reakce (klikací) */}
                    {!isSystem && (
                      <div className="mt-1 flex items-center gap-1 text-[12px]">
                        {Object.entries(reactionMap).map(([emo, cnt]) => (
                          <button
                            key={emo}
                            onClick={() => toggleReaction(m.id, emo)}
                            className="px-1 rounded bg-zinc-800 border border-zinc-700 hover:border-[var(--rgsgold)]"
                            title={`toggle ${emo}`}
                          >
                            {emo} {cnt}
                          </button>
                        ))}
                        <div className="relative">
                          <button
                            onClick={() => setPickerFor(pickerFor===m.id ? null : m.id)}
                            className="px-1 rounded border border-zinc-700 hover:border-[var(--rgsgold)]"
                            title="Přidat reakci"
                          >
                            +
                          </button>
                          {pickerFor===m.id && (
                            <div className="absolute z-50 mt-1 right-0">
                              <EmojiPicker
                                onSelect={(emo)=> toggleReaction(m.id, emo)}
                                onClose={()=> setPickerFor(null)}
                              />
                            </div>
                          )}
                        </div>
                        {/* akce pod bublinou */}
                        <div className="ml-auto flex items-center gap-2">
                          <button onClick={() => setReplyTo(m)} className="text-zinc-300 hover:text-zinc-100">Odpovědět</button>
                          {mine && <button onClick={() => deleteMessage(m.id)} className="text-zinc-300 hover:text-red-300">Smazat</button>}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )
            })
          )}
        </div>

        {/* composer */}
        <div className="sticky bottom-0 z-10 bg-black/80 backdrop-blur border-t border-zinc-800 px-3 py-2">
          {replyTo && (
            <div className="px-3 py-2 mb-1 text-xs border border-zinc-700 rounded bg-zinc-900">
              Odpověď na:{' '}
              {replyTo.mediaUrl
                ? (replyTo.mediaType?.startsWith('image') ? '📷 obrázek' : '📎 příloha')
                : replyTo.content?.slice(0, 80)}
              <button className="ml-2 underline" onClick={() => setReplyTo(null)}>zrušit</button>
            </div>
          )}
          <div className="flex gap-2">
            <input
              value={input}
              onChange={(e) => { setInput(e.target.value); sendTyping() }}
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendText() } }}
              className="flex-1 rounded bg-zinc-800 px-3 py-2"
              placeholder="Napiš zprávu…"
            />
            <input
              ref={fileRef} type="file" accept="image/*,video/*"
              onChange={(e) => { const f = e.target.files?.[0]; if (f) sendFile(f) }}
              className="hidden"
            />
            <button onClick={() => fileRef.current?.click()} className="px-3 py-2 rounded border border-zinc-700 hover:border-[var(--rgsgold)] text-sm">📎</button>
            <button onClick={sendText} className="px-4 py-2 rounded bg-[var(--rgsgold)] text-black">Poslat</button>
          </div>
        </div>
      </div>
    </main>
  )
}