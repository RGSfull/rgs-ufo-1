'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'

export default function NewGroupButton(){
  const [open,setOpen]=useState(false)
  const [name,setName]=useState('')
  const [loading,setLoading]=useState(false)
  const [error,setError]=useState<string|null>(null)
  const r = useRouter()
  async function create(){
    setLoading(true); setError(null)
    try{
      const res = await fetch('/api/groups',{ method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ name, isChannel:true }) })
      if(res.status===201){ setOpen(false); setName(''); r.refresh() }
      else {
        const payload = (await res.json().catch(() => null)) as { error?: string } | null
        setError(payload?.error ?? 'Chyba vytvoření')
      }
    }catch(error){
      const message = error instanceof Error ? error.message : String(error)
      setError(message)
    } finally{ setLoading(false) }
  }
  return (
    <div className="contents">
      <button type="button" onClick={()=>setOpen(true)} className='px-3 py-2 rounded bg-[var(--rgsgold)] text-black text-sm font-medium'>Nová skupina</button>
      {open && (
        <div className='fixed inset-0 bg-black/70 grid place-items-center p-4 z-50'>
          <div className='w-full max-w-sm rounded-2xl bg-zinc-900 border border-zinc-800 p-5'>
            <h3 className='text-lg mb-3'>Vytvořit skupinu</h3>
            <input className='w-full px-3 py-2 bg-zinc-800 rounded mb-3' placeholder='Název skupiny' value={name} onChange={e=>setName(e.target.value)} />
            {error && <p className='text-sm text-red-400 mb-2'>{error}</p>}
            <div className='flex justify-end gap-2'>
              <button type="button" className='px-3 py-2 rounded border border-zinc-700' onClick={()=>setOpen(false)}>Zrušit</button>
              <button type="button" disabled={loading||name.length<2} onClick={create} className='px-3 py-2 rounded bg-[var(--rgsgold)] text-black disabled:opacity-50'>{loading?'Vytvářím…':'Vytvořit'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
