"use client"
import useSWR, { mutate } from 'swr'
import { useParams } from 'next/navigation'
import { useEffect, useMemo, useRef, useState } from 'react'
import MobileFrame from '@/app/components/ui/MobileFrame'
import TtlMenu from '@/components/chat/TtlMenu'

const fetcher = (u: string) => fetch(u).then(r => r.json())

export default function RoomPage() {
  const params = useParams<{ groupId: string }>()
  const groupId = useMemo(() => {
    if (!params) return ''
    const value = params.groupId as unknown
    if (typeof value === 'string') return value
    if (Array.isArray(value)) return value[0] ?? ''
    return ''
  }, [params])

  if (!groupId) {
    return null
  }
  const key = `/api/messages?groupId=${groupId}`
  const { data } = useSWR(key, fetcher, { refreshInterval: 2000, revalidateOnFocus: true })
  const [text, setText] = useState('')
  const scroller = useRef<HTMLDivElement>(null)

  const me = data?.me as string | undefined
  const msgs = data?.messages ?? []
  const title = data?.group?.title ?? 'Místnost'

  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: 'instant' as any })
  }, [msgs.length])

  useEffect(() => {
    if (!msgs.length) return
    fetch(`/api/groups/${groupId}/seen`, { method: 'POST' }).catch(() => {})
  }, [groupId, msgs.length])

  async function send() {
    const t = text.trim()
    if (!t) return
    setText('')
    await fetch('/api/messages', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ groupId, text: t }) })
    mutate(key)
  }

  return (
    <MobileFrame
      header={
        <div className="flex items-center gap-2 w-full">
          <a className="text-sm opacity-70" href="/chat">←</a>
          <div className="flex-1 truncate">{title}</div>
          <TtlMenu kind="group" targetId={groupId} />
          <a className="text-sm opacity-80" href="/contacts" title="Hledat">🔍</a>
        </div>
      }
    >
      <div ref={scroller} className="flex-1 overflow-auto p-3 space-y-2">
        {msgs.length === 0 ? (
          <div className="opacity-60 text-sm p-6 text-center">Žádné zprávy. Napiš první.</div>
        ) : (
          msgs.map((m: any) => {
            const mine = me && m.authorId === me
            return (
              <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[75%] px-3 py-2 rounded-2xl border border-white/10 ${mine ? 'bg-pink-600/30' : 'bg-zinc-900/60'}`}>
                  <div className="text-sm whitespace-pre-wrap">{m.text}</div>
                  <div className="text-[10px] opacity-60 mt-1">{new Date(m.createdAt).toLocaleTimeString()}</div>
                </div>
              </div>
            )
          })
        )}
      </div>
      <div className="border-t border-white/10 p-2 flex gap-2">
        <input value={text} onChange={e => setText(e.target.value)} placeholder="Napiš zprávu…" className="flex-1 bg-zinc-900/70 border border-white/10 rounded-xl px-3 py-2 outline-none" onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() } }} />
        <button onClick={send} className="px-4 rounded-xl bg-pink-600 hover:bg-pink-500 text-white">Poslat</button>
      </div>
    </MobileFrame>
  )
}
