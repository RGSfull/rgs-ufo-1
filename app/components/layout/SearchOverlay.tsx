'use client'
import { useEffect, useState } from 'react'

type SearchResult = {
  users: Array<{ id: string; email: string | null; displayName: string | null }>
  groups: Array<{ id: string; name: string; isChannel: boolean }>
  products: Array<{ id: string; title: string; priceCents: number }>
}

const emptyResult: SearchResult = { users: [], groups: [], products: [] }

export default function SearchOverlay({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [q, setQ] = useState('')
  const [data, setData] = useState<SearchResult>(emptyResult)
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined
    if (q.trim()) {
      timer = setTimeout(async () => {
        const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`, { cache: 'no-store' })
        if (!res.ok) {
          setData({ users: [], groups: [], products: [] })
          return
        }
        const payload = (await res.json()) as SearchResult
        setData(payload)
      }, 250)
    } else {
      setData({ users: [], groups: [], products: [] })
    }
    return () => {
      if (timer) clearTimeout(timer)
    }
  }, [q])

  return (
    <div className={`fixed inset-0 z-40 ${open ? 'visible' : 'invisible'}`}>
      <div className={`absolute inset-0 bg-black/60 transition-opacity ${open?'opacity-100':'opacity-0'}`} onClick={onClose}/>
      <div className={`absolute top-12 left-1/2 -translate-x-1/2 w-[92%] max-w-[480px] rg-glass border border-zinc-800 rounded-2xl p-3 transition ${open?'opacity-100':'opacity-0'}`}>
        <input
          autoFocus
          value={q}
          onChange={(e)=>setQ(e.target.value)}
          placeholder="Hledej uživatele, skupiny, shop…"
          className="w-full px-3 py-2 bg-zinc-900/70 border border-zinc-700 rounded focus:outline-none focus:border-[var(--rgsgold)] text-sm"
        />
        <div className="mt-3 grid gap-2 text-sm">
          {data.users.length>0 && (<div>
            <div className="text-xs text-zinc-400 mb-1">Uživatelé</div>
            {data.users.map(u=>(
              <a key={u.id} href="/contacts" className="block px-3 py-2 rounded border border-zinc-800 hover:border-[var(--rgsgold)]">
                {u.displayName ?? u.email}
              </a>
            ))}
          </div>)}
          {data.groups.length>0 && (<div>
            <div className="text-xs text-zinc-400 mb-1">Skupiny/Kanály</div>
            {data.groups.map(g=>(
              <a key={g.id} href={`/chat/${g.id}`} className="block px-3 py-2 rounded border border-zinc-800 hover:border-[var(--rgsgold)]">
                {g.name} {g.isChannel ? '• channel' : '• group'}
              </a>
            ))}
          </div>)}
          {data.products.length>0 && (<div>
            <div className="text-xs text-zinc-400 mb-1">Shop</div>
            {data.products.map(p=>(
              <a key={p.id} href="/shop" className="block px-3 py-2 rounded border border-zinc-800 hover:border-[var(--rgsgold)]">{p.title}</a>
            ))}
          </div>)}
          {(data.users.length+data.groups.length+data.products.length===0 && q) && (
            <div className="text-zinc-500 text-xs">Nic nenalezeno…</div>
          )}
        </div>
      </div>
    </div>
  )
}