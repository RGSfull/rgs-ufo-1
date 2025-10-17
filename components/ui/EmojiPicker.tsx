// app/components/ui/EmojiPicker.tsx
'use client'
import { useMemo, useState } from 'react'

const CATEGORIES = {
  'Reakce ❤️': ['❤️','🧡','💛','💚','💙','💜','🤍','🤎','💔','❣️','💕','🔥','✨','🎉','👏','👍','👎','🙏','💪','🤝','🖤','💀'],
  'Lidé 👤': ['😀','😅','😂','🤣','🙂','😉','😍','🥰','😘','🤔','😮','😱','😴','🥳','😎','🤓','😐','🙄'],
  'Příroda 🌿': ['🌙','☀️','⭐','⚡','🔥','❄️','💧','🌊','🌪️','🌈','🌸','🌹','🍀','🌳','🍄','🦋'],
  'Objekty 🎯': ['💎','🕯️','🧨','🎯','🎭','🔮','🧪','🧬','🗝️','🔒','🧠','💬','📎','🛰️','⏳','🛡️'],
  'Symboly ✨': ['♠️','♣️','♥️','♦️','⚜️','♾️','☯️','☮️','✝️','✡️','🔺','🔻','◼️','⚫','⚪','🔷','🔶','⛓️'],
} as const satisfies Record<string, readonly string[]>

type CategoryKey = keyof typeof CATEGORIES
const CATEGORY_KEYS = Object.keys(CATEGORIES) as CategoryKey[]
const ALL_EMOJIS = CATEGORY_KEYS.flatMap((key) => [...CATEGORIES[key]])

export default function EmojiPicker({
  onSelect, onClose,
}: { onSelect: (emoji: string) => void; onClose: () => void }) {
  const [active, setActive] = useState<CategoryKey>('Reakce ❤️')
  const [q, setQ] = useState('')
  const filtered = useMemo(() => {
    const s = q.trim()
    if (!s) return CATEGORIES[active]
    return ALL_EMOJIS.filter(e => e.includes(s))
  }, [q, active])

  return (
    <div className="bg-[#0b0d10]/95 border border-zinc-800 rounded-2xl shadow-2xl backdrop-blur p-3 w-[380px] max-w-[92vw]">
      <div className="flex gap-1 mb-2 overflow-x-auto">
        {CATEGORY_KEYS.map(k => (
          <button
            key={k}
            onClick={() => { setActive(k); setQ('') }}
            className={`px-2 py-1 rounded-lg text-xs border ${active===k?'border-[var(--rgsgold)] text-[var(--rgsgold)]':'border-zinc-800 text-zinc-400 hover:border-zinc-600'}`}
          >{k}</button>
        ))}
      </div>
      <div className="mb-2">
        <input value={q} onChange={e=>setQ(e.target.value)} placeholder="Hledej emoji…"
          className="w-full text-sm px-3 py-2 bg-zinc-900/70 border border-zinc-700 rounded focus:outline-none focus:border-[var(--rgsgold)]"/>
      </div>
      <div className="grid grid-cols-10 gap-2 p-1">
        {filtered.map(e => (
          <button key={`${active}-${e}`} onClick={() => { onSelect(e); onClose() }}
            className="text-xl leading-none px-2 py-2 rounded bg-zinc-900/40 border border-zinc-800 hover:bg-zinc-900 hover:border-[var(--rgsgold)] hover:scale-110 transition"
            title={e}>{e}</button>
        ))}
        {filtered.length===0 && <div className="col-span-10 text-center text-xs text-zinc-500 py-4">Nic nenalezeno.</div>}
      </div>
      <div className="mt-2 flex items-center justify-between">
        <span className="text-[11px] text-zinc-500">Vyber a přidej jako reakci</span>
        <button onClick={onClose} className="px-2 py-1 text-xs rounded border border-zinc-800 text-zinc-400 hover:border-[var(--rgsgold)] hover:text-[var(--rgsgold)]">Zavřít</button>
      </div>
    </div>
  )
}