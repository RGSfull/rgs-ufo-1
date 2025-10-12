'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

export default function RegisterPage() {
  const r = useRouter()
  const [displayName, setDisplayName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [password2, setPassword2] = useState('')
  const [err, setErr] = useState<string | null>(null)
  const [ok, setOk] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function submit() {
    setErr(null); setOk(null)
    if (!email || !password) { setErr('Vyplň email i heslo'); return }
    if (password !== password2) { setErr('Hesla se neshodují'); return }
    setLoading(true)
    const res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type':'application/json' },
      body: JSON.stringify({ email, password, displayName })
    })
    const j = await res.json().catch(()=> ({}))
    setLoading(false)
    if (!res.ok) { setErr(j?.error || 'Registrace selhala'); return }
    setOk('Účet vytvořen. Přesměrovávám na přihlášení…')
    setTimeout(()=> r.push('/login'), 700)
  }

  return (
    <main className="min-h-dvh rg-bg text-white grid place-items-center p-6">
      <div className="w-full max-w-sm rg-glass border border-zinc-800 rounded-2xl p-6">
        <h1 className="text-xl font-semibold tracking-widest rg-gold-text mb-4 text-center">Vytvořit účet</h1>
        <div className="space-y-3">
          <input
            type="text"
            placeholder="Zobrazované jméno (volitelné)"
            value={displayName}
            onChange={(e)=>setDisplayName(e.target.value)}
            className="w-full px-3 py-2 bg-zinc-800/80 border border-zinc-700 rounded focus:outline-none focus:border-[var(--rgsgold)]"
          />
          <input
            type="email"
            placeholder="E-mail"
            value={email}
            onChange={(e)=>setEmail(e.target.value)}
            className="w-full px-3 py-2 bg-zinc-800/80 border border-zinc-700 rounded focus:outline-none focus:border-[var(--rgsgold)]"
          />
          <input
            type="password"
            placeholder="Heslo"
            value={password}
            onChange={(e)=>setPassword(e.target.value)}
            className="w-full px-3 py-2 bg-zinc-800/80 border border-zinc-700 rounded focus:outline-none focus:border-[var(--rgsgold)]"
          />
          <input
            type="password"
            placeholder="Heslo znovu"
            value={password2}
            onChange={(e)=>setPassword2(e.target.value)}
            className="w-full px-3 py-2 bg-zinc-800/80 border border-zinc-700 rounded focus:outline-none focus:border-[var(--rgsgold)]"
          />
          {err && <div className="text-xs text-red-400">{err}</div>}
          {ok && <div className="text-xs text-green-400">{ok}</div>}
          <button
            onClick={submit}
            disabled={loading || !email || !password || password !== password2}
            className="w-full px-3 py-2 rounded bg-[var(--rgsgold)] text-black hover:brightness-110 disabled:opacity-60"
          >
            {loading ? 'Vytvářím…' : 'Registrovat'}
          </button>
          <div className="text-xs text-zinc-400 text-center">
            Už máš účet? <Link href="/login" className="underline">Přihlásit</Link>
          </div>
        </div>
      </div>
    </main>
  )
}