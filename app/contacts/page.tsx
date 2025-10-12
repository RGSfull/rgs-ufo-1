'use client'

import BackBar from '@/app/(core)/home/BackBar'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'

type User = {
  id: string
  email: string
  displayName: string | null
  createdAt: string
}

export default function ContactsPage() {
  const [q, setQ] = useState('')
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(false)
  const r = useRouter()

  async function load(query = '') {
    setLoading(true)
    try {
      const res = await fetch(`/api/users${query ? `?q=${encodeURIComponent(query)}` : ''}`, {
        cache: 'no-store',
      })
      if (!res.ok) {
        console.warn('GET /api/users failed:', res.status, await res.text())
        setUsers([])
        return
      }
      const j = await res.json()
      setUsers(j.users || [])
    } catch {
      setUsers([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  async function startDM(userId: string) {
    try {
      const res = await fetch('/api/dm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId }), // posíláme ID cílového uživatele
      })

      const raw = await res.text()
      let j: any = {}
      try { j = JSON.parse(raw) } catch {}

      if (!res.ok) {
        alert(`DM chyba (${res.status}): ${j?.error || raw || 'neznámá chyba'}`)
        return
      }

      if (j?.groupId) {
        r.push(`/chat/${j.groupId}`)
      } else {
        alert('DM: nečekaná odpověď serveru.')
      }
    } catch (err: any) {
      alert(`DM network error: ${String(err?.message || err)}`)
    }
  }

  return (
    <main className="min-h-dvh text-white flex flex-col items-center">
      <div className="w-full max-w-[480px]">
        <BackBar title="Kontakty" to="/home" />

        <div className="p-4">
          {/* vyhledávání */}
          <div className="flex gap-2 mb-4">
            <input
              className="flex-1 rounded bg-zinc-800 px-3 py-2"
              placeholder="Hledej jméno nebo e-mail…"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') load(q) }}
            />
            <button
              className="px-3 py-2 rounded bg-[var(--rgsgold)] text-black"
              onClick={() => load(q)}
            >
              Hledat
            </button>
          </div>

          {/* seznam kontaktů */}
          {loading ? (
            <p className="text-zinc-400">Načítám…</p>
          ) : users.length === 0 ? (
            <p className="text-zinc-400">Nikdo nenalezen.</p>
          ) : (
            <ul className="space-y-2">
              {users.map((u) => (
                <li
                  key={u.id}
                  className="p-3 rounded-xl bg-zinc-900 border border-zinc-800 flex items-center justify-between"
                >
                  <div className="min-w-0">
                    <div className="font-medium truncate">
                      {u.displayName ?? u.email.split('@')[0]}
                    </div>
                    <div className="text-xs text-zinc-400 truncate">{u.email}</div>
                  </div>
                  <button
                    className="text-xs px-2 py-1 rounded bg-zinc-800 border border-zinc-700 hover:border-[var(--rgsgold)]"
                    onClick={() => startDM(u.id)}
                  >
                    Začít chat
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </main>
  )
}