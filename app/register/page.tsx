"use client"
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import AuthCard from '@/components/auth/AuthCard'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'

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
		const res = await fetch('/api/register', {
			method: 'POST', headers: { 'Content-Type':'application/json' },
			body: JSON.stringify({ email, password, displayName })
		})
		const j = await res.json().catch(()=> ({}))
		setLoading(false)
		if (!res.ok) { setErr(j?.error || 'Registrace selhala'); return }
		setOk('Účet vytvořen. Přesměrování na přihlášení…')
		setTimeout(()=> r.push('/login'), 700)
	}

	return (
		<main className="min-h-dvh rg-bg text-white grid place-items-center p-6">
			<AuthCard>
				<h2 className="sr-only">Registrace</h2>
				<div className="space-y-3">
					<Input type="text" placeholder="Zobrazované jméno (volitelné)" value={displayName} onChange={(e)=>setDisplayName(e.target.value)} className="bg-zinc-900/70 border border-zinc-800 focus:outline-none focus:border-[var(--rgsgold)]" />
					<Input type="email" placeholder="E-mail" value={email} onChange={(e)=>setEmail(e.target.value)} className="bg-zinc-900/70 border border-zinc-800 focus:outline-none focus:border-[var(--rgsgold)]" />
					<Input type="password" placeholder="Heslo" value={password} onChange={(e)=>setPassword(e.target.value)} className="bg-zinc-900/70 border border-zinc-800 focus:outline-none focus:border-[var(--rgsgold)]" />
					<Input type="password" placeholder="Heslo znovu" value={password2} onChange={(e)=>setPassword2(e.target.value)} className="bg-zinc-900/70 border border-zinc-800 focus:outline-none focus:border-[var(--rgsgold)]" />
					{err && <div className="text-xs text-red-400">{err}</div>}
					{ok && <div className="text-xs text-green-400">{ok}</div>}
					<Button onClick={submit} disabled={loading || !email || !password || password !== password2} className="w-full hover:brightness-110 disabled:opacity-60">{loading ? 'Vytvářím…' : 'Registrovat'}</Button>
					<p className="text-xs text-zinc-400 text-center">Už máš účet? <a href="/login" className="underline hover:text-zinc-200">Přihlášení</a></p>
				</div>
			</AuthCard>
		</main>
	)
}
