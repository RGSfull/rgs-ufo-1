// app/ai/page.tsx
'use client'

import TopBar from '@/app/components/layout/TopBar'
import SideDrawer from '@/app/components/layout/SideDrawer'
import { useState } from 'react'

export default function AIPage() {
  const [drawer, setDrawer] = useState(false)
  const [q, setQ] = useState('')
  const [msgs, setMsgs] = useState<{role:'user'|'ai'; content:string}[]>([
    { role: 'ai', content: '⟨∴⟩ Σyɳ∂ıκατ core inicializován. Ptej se, operative.' }
  ])
  
async function ask() {
  const text = q.trim()
  if (!text) return
  setQ('')
  setMsgs(m => [...m, { role: 'user', content: text }])
  try {
  
    const res = await fetch('/api/ai', {
      method:'POST',
      headers:{ 'Content-Type':'application/json' },
      body: JSON.stringify({ messages: msgs.concat({ role:'user', content:text }) })
    })
    const j = await res.json()
    setMsgs(m => [...m, { role: 'ai', content: j.reply || '(žádná odpověď)' }])
  } catch {
    setMsgs(m => [...m, { role: 'ai', content: 'Dočasně nedostupné.' }])
  }
}

  return (
    <main className="min-h-dvh text-white rg-bg">
      <TopBar onMenu={()=>setDrawer(true)} onSearch={()=>{}} onOpenSearch={()=>{}} />
      <div className="mx-auto max-w-[480px] px-3 py-3 flex flex-col gap-3">
        <div className="rg-glass border border-zinc-800 rounded-2xl p-4">
          <div className="text-sm text-zinc-400 mb-2">AI — Svatyně poznání</div>
          <div className="max-h-[60vh] overflow-y-auto space-y-2">
            {msgs.map((m, i) => (
              <div key={i} className={`text-sm ${m.role==='ai' ? 'text-zinc-200' : 'text-zinc-300'}`}>
                <span className="opacity-60 mr-2">{m.role==='ai'?'AI':'Ty'}</span>
                <span>{m.content}</span>
              </div>
            ))}
          </div>
          <div className="mt-3 flex gap-2">
            <input
              value={q}
              onChange={(e)=>setQ(e.target.value)}
              onKeyDown={(e)=>{ if(e.key==='Enter' && !e.shiftKey){ e.preventDefault(); ask() } }}
              placeholder="Zeptej se…"
              className="flex-1 px-3 py-2 bg-zinc-900/70 border border-zinc-700 rounded focus:outline-none focus:border-[var(--rgsgold)]"
            />
            <button onClick={ask} className="px-3 py-2 rounded bg-[var(--rgsgold)] text-black hover:brightness-110">
              Poslat
            </button>
          </div>
        </div>
      </div>

      <SideDrawer open={drawer} onClose={()=>setDrawer(false)} />
    </main>
  )
}