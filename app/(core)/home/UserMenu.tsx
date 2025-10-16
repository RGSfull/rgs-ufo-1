'use client'

import { useSession, signOut } from 'next-auth/react'
import Dropdown from '@/components/ui/Dropdown'
import { useEffect, useState } from 'react'

type SessionUser = {
  email?: string | null
  name?: string | null
  globalRole?: 'SUPEROWNER' | 'USER'
}

export default function UserMenu() {
  const { data } = useSession()
  const user = (data?.user as SessionUser | undefined) ?? undefined
  const email = typeof user?.email === 'string' ? user.email : undefined
  const globalRole = user?.globalRole
  const display = email ? email.split('@')[0] : user?.name ?? 'Operative'
  const initials = display.slice(0, 2).toUpperCase()

  // simple theme toggle (přepne root proměnné)
  const [dark, setDark] = useState(true)
  useEffect(() => {
    const r = document.documentElement
    if (dark) {
      r.style.setProperty('--background', '#000')
      r.style.setProperty('--foreground', '#fff')
    } else {
      r.style.setProperty('--background', '#0a0a0a')
      r.style.setProperty('--foreground', '#e5e5e7')
    }
  }, [dark])

  const badge =
    globalRole &&
    (globalRole === 'SUPEROWNER' ? (
      <span className="text-[10px] px-2 py-1 rounded uppercase tracking-wider border border-[var(--rgsgold)] text-[var(--rgsgold)]">
        {globalRole}
      </span>
    ) : (
      <span className="text-[10px] px-2 py-1 rounded uppercase tracking-wider border border-zinc-600 text-zinc-400">
        {globalRole}
      </span>
    ))

  return (
    <div className="flex items-center gap-3">
      {badge}
      <Dropdown
        button={
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-zinc-800 border border-zinc-700 grid place-items-center text-xs">
              {initials}
            </div>
            <span className="text-sm text-zinc-200 hidden sm:inline">{display}</span>
          </div>
        }
      >
        <div className="p-2">
          <div className="px-3 py-2 text-zinc-400 text-xs border-b border-zinc-800">
            Přihlášen jako <span className="text-zinc-200">{email ?? display}</span>
          </div>
          <button
            className="w-full text-left px-3 py-2 hover:bg-zinc-900 rounded-lg"
            onClick={() => setDark((v) => !v)}
          >
            {dark ? 'Světlější temno (β)' : 'Hloubka temna (β)'}
          </button>
          <a href="/settings" className="block px-3 py-2 hover:bg-zinc-900 rounded-lg">
            Nastavení
          </a>
          <button
            onClick={() => signOut({ callbackUrl: '/login' })}
            className="w-full text-left px-3 py-2 hover:bg-zinc-900 rounded-lg text-red-300"
          >
            Odhlásit
          </button>
        </div>
      </Dropdown>
    </div>
  )
}