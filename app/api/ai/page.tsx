// app/ai/page.tsx
'use client'

import { useState } from 'react'
import TopBar from '@/app/components/layout/TopBar'
import SideDrawer from '@/app/components/layout/SideDrawer'

type ChatMsg = { role: 'user' | 'ai' | 'system'; content: string }

export default function AIPage() {
  const [drawer, setDrawer] = useState(false)
  const [input, setInput] = useState('')
  const [messages, setMessages] = useState<ChatMsg[]>([
    { role: 'ai', content: '⟨∴⟩ Syndikát AI Core inicializován. Ptej se, operative.' },
  ])
  const [busy, setBusy] = useState(false)

  async function ask() {
    const text = input.trim()
    if (!text || busy) return
    setInput('')
    setBusy(true)
    setMessages((m) => [...m, { role: 'user', content: text }])

    try {
      const res = await fetch('/api/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: messages
            .filter((m) => m.role !== 'system')
            .map((m) => ({ role: m.role === 'ai' ? 'assistant' : m.role, content: m.content }))
            .concat({ role: 'user', content: text }),
        }),
      })

      const data = await res.json().catch(() => ({}))
      if (res.ok && data.reply) {
        setMessages((m) => [...m, { role: 'ai', content: data.reply as string }])
      } else {
        const errText = data?.error || 'AI dočasně nedostupné.'
        setMessages((m) => [...m, { role: 'ai', content: `⚠️ ${errText}` }])
      }
    } catch {
      setMessages((m) => [...m, { role: 'ai', content: '⚠️ Síťová chyba při komunikaci s AI.' }])
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="min-h-dvh text-white rg-bg">
      <TopBar onMenu={() => setDrawer(true)} onSearch={() => {}} onOpenSearch={() => {}} />

      <div className="mx-auto max-w-[480px] px-3 py-3 flex flex-col gap-3 h-[calc(100dvh-56px)]">
        {/* Glass panel */}
        <div className="rg-glass border border-zinc-800 rounded-2xl p-4 flex-1 flex flex-col min-h-0">
          <div className="text-sm text-zinc-400 mb-2">AI — Svatyně poznání</div>

          {/* Feed */}
          <div className="flex-1 overflow-y-auto space-y-2 pr-1">
            {messages.map((m, i) => (
              <div key={i} className={`text-sm leading-relaxed`}>
                <span className="opacity-60 mr-2 text-xs">
                  {m.role === 'ai' ? 'AI' : m.role === 'user' ? 'Ty' : 'System'}
                </span>
                <span
                  className={
                    m.role === 'ai'
                      ? 'text-zinc-200'
                      : m.role === 'user'
                      ? 'text-zinc-300'
                      : 'text-zinc-400'
                  }
                >
                  {m.content}
                </span>
              </div>
            ))}
          </div>

          {/* Composer */}
          <div className="mt-3 flex gap-2">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault()
                  ask()
                }
              }}
              placeholder="Zeptej se…"
              className="flex-1 px-3 py-2 bg-zinc-900/70 border border-zinc-700 rounded focus:outline-none focus:border-[var(--rgsgold)]"
            />
            <button
              onClick={ask}
              disabled={busy || !input.trim()}
              className="px-3 py-2 rounded bg-[var(--rgsgold)] text-black hover:brightness-110 disabled:opacity-60"
            >
              {busy ? '…' : 'Poslat'}
            </button>
          </div>
        </div>
      </div>

      <SideDrawer open={drawer} onClose={() => setDrawer(false)} />
    </main>
  )
}