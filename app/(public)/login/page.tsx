'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { signIn } from 'next-auth/react'
import Link from 'next/link'

export default function LoginPage() {
  const r = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [err, setErr] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function doLogin() {
    setLoading(true); setErr(null)
    const res = await signIn('credentials', { redirect: false, email, password })
    setLoading(false)
    if (!res?.error) r.push('/chat')
    else setErr('Špatný email nebo heslo')
  }

  return (
    <main className="min-h-dvh rg-bg text-white grid place-items-center p-6">
      <div className="w-full max-w-sm rg-glass border border-zinc-800 rounded-2xl p-6">
        <h1 className="text-xl font-semibold tracking-widest rg-gold-text mb-4 text-center">INNER CIRCLE</h1>
        <div className="space-y-3">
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
          {err && <div className="text-xs text-red-400">{err}</div>}
          <button
            onClick={doLogin}
            disabled={loading || !email || !password}
            className="w-full px-3 py-2 rounded bg-[var(--rgsgold)] text-black hover:brightness-110 disabled:opacity-60"
          >
            {loading ? 'Přihlašuji…' : 'Přihlásit'}
          </button>
          <div className="text-xs text-zinc-400 text-center">
            Nemáš účet? <Link href="/register" className="underline">Registrace</Link>
          </div>
        </div>
      </div>
    </main>
  )
}