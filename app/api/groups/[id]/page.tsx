'use client'
import { useEffect, useRef, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'

type Msg = { id: string; content: string; authorId: string; createdAt: string }
type Group = { id: string; name: string; isChannel: boolean }

export default function ChatRoom() {
  const { id: groupId } = useParams() as { id: string }
  const r = useRouter()
  const [messages, setMessages] = useState<Msg[]>([])
  const [input, setInput] = useState('')
  const [g, setG] = useState<Group | null>(null)
  const [myId, setMyId] = useState<string | null>(null)
  const feedRef = useRef<HTMLDivElement>(null)

  // získej moje ID ze session (NextAuth endpoint)
  useEffect(() => {
    fetch('/api/auth/session').then(async (res) => {
      const j = await res.json().catch(() => ({}))
      setMyId(j?.user?.id ?? null)
    })
  }, [])

  // název roomky
  useEffect(() => {
    fetch(`/api/groups/${groupId}`).then(async (res) => { if (res.ok) setG((await res.json()).group) })
  }, [groupId])

  // načti historii
  async function loadHistory() {
    const res = await fetch(`/api/messages?groupId=${groupId}`, { cache: 'no-store' })
    if (res.ok) setMessages((await res.json()).messages || [])
  }

  // SSE + fallback polling
  useEffect(() => {
    loadHistory().then(() => {
      const es = new EventSource(`/api/chat/stream?groupId=${groupId}`)
      es.onmessage = (ev) => {
        try {
          const data = JSON.parse(ev.data)
          if (data?.type === 'message:new') setMessages((m) => [...m, data.message])
        } catch {}
      }
      const int = setInterval(loadHistory, 8000) // lehký polling pro jistotu
      return () => { clearInterval(int); es.close() }
    })
  }, [groupId])

  useEffect(() => {
    feedRef.current?.scrollTo({ top: feedRef.current.scrollHeight, behavior: 'smooth' })
  }, [messages.length])

  async function send() {
    const content = input.trim()
    if (!content) return
    setInput('')
    setMessages((m) => [...m, { id: 'temp-' + Date.now(), content, authorId: myId ?? 'me', createdAt: new Date().toISOString() }])
    const res = await fetch('/api/messages', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ groupId, content }),
    })
    if (!res.ok) alert('Nepodařilo se odeslat zprávu')
  }

  return (
    <main className="min-h-dvh text-white flex flex-col items-center">
      <div className="w-full max-w-[480px] flex flex-col h-dvh">
        {/* header */}
        <div className="sticky top-0 z-10 bg-black/80 backdrop-blur border-b border-zinc-800 px-3 py-2 flex items-center gap-3">
          <button onClick={() => r.push('/chat')} className="px-3 py-1.5 rounded border border-zinc-700 hover:border-[var(--rgsgold)] text-sm">← Zpět</button>
          <div className="text-sm text-zinc-400">{g?.isChannel ? 'Veřejné' : 'Soukromé'}</div>
          <div className="font-medium truncate">{g?.name ?? 'Room'}</div>
        </div>

        {/* messages */}
        <div ref={feedRef} className="flex-1 overflow-y-auto px-3 py-2 space-y-2">
          {messages.length === 0 ? (
            <p className="text-zinc-500">Žádné zprávy. Napiš první…</p>
          ) : (
            messages.map((m) => {
              const mine = myId && m.authorId === myId
              return (
                <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[75%] rounded-2xl px-3 py-2 text-sm border
                    ${mine
                      ? 'bg-[var(--rgsgold)] text-black border-[var(--rgsgold)]'
                      : 'bg-zinc-900 text-zinc-100 border-zinc-800'
                    }`}>
                    <div className="opacity-60 text-[10px] mb-0.5">
                      {new Date(m.createdAt).toLocaleTimeString()}
                    </div>
                    <div>{m.content}</div>
                  </div>
                </div>
              )
            })
          )}
        </div>

        {/* composer */}
        <div className="sticky bottom-0 z-10 bg-black/80 backdrop-blur border-t border-zinc-800 px-3 py-2">
          <div className="flex gap-2">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() } }}
              className="flex-1 rounded bg-zinc-800 px-3 py-2"
              placeholder="Napiš zprávu…"
            />
            <button onClick={send} className="px-4 py-2 rounded bg-[var(--rgsgold)] text-black">Poslat</button>
          </div>
        </div>
      </div>
    </main>
  )
}