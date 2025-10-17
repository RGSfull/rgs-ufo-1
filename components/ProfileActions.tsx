"use client"
import { useState } from 'react'

type Relation = { iSent: 'PENDING'|'CONFIRMED'|'BLOCKED'|null; heSent: 'PENDING'|'CONFIRMED'|'BLOCKED'|null; isMutual: boolean; contactCount?: number }

export default function ProfileActions({ userId, relation: init }: { userId: string; relation: Relation }) {
  const [rel, setRel] = useState(init)
  const [busy, setBusy] = useState(false)

  async function call(url: string, body: any) {
    setBusy(true)
    try {
      const res = await fetch(url, { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(body) })
      const json = await res.json().catch(()=> ({} as any))
      if (!res.ok) throw new Error(json?.error || json?.message || 'Error')
      return json
    } finally { setBusy(false) }
  }

  if (rel.isMutual) return <span className="text-[12px] text-zinc-400">✓ Vzájemné kontakty</span>

  if (rel.heSent === 'PENDING')
    return (
      <div className="flex gap-2">
        <button disabled={busy} onClick={async()=>{ if(await call('/api/contacts/accept',{ fromId:userId })) setRel({ ...rel, heSent:'CONFIRMED', iSent:'CONFIRMED', isMutual:true }) }}
          className="px-3 py-1.5 rounded bg-[var(--rgsgold)] text-black text-sm">Přijmout</button>
        <button disabled={busy} onClick={async()=>{ if(await call('/api/contacts/decline',{ fromId:userId })) setRel({ ...rel, heSent:null }) }}
          className="px-3 py-1.5 rounded border border-zinc-700 hover:border-red-500 text-sm">Odmítnout</button>
      </div>
    )

  if (rel.iSent === 'PENDING')
    return (
      <button disabled={busy} onClick={async()=>{ if(await call('/api/contacts/cancel',{ targetId:userId })) setRel({ ...rel, iSent:null }) }}
        className="px-3 py-1.5 rounded border border-zinc-700 hover:border-[var(--rgsgold)] text-sm">Zrušit žádost…</button>
    )

  return (
    <button disabled={busy} onClick={async()=>{ if(await call('/api/contacts/request',{ targetId:userId })) setRel({ ...rel, iSent:'PENDING' }) }}
      className="px-3 py-1.5 rounded border border-zinc-700 hover:border-[var(--rgsgold)] text-sm">Přidat do kontaktů</button>
  )
}
