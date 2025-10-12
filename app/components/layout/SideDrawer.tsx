'use client'

import { useEffect, useRef, useState } from 'react'
import { useSession, signOut } from 'next-auth/react'
import Link from 'next/link'
import { getGhost, setGhost } from '@/app/components/ThemeController'

type Profile = {
  displayName?: string
  username?: string
  bio?: string
  avatarUrl?: string
}

export default function SideDrawer({
  open,
  onClose,
}: {
  open: boolean
  onClose: () => void
}) {
  const panelRef = useRef<HTMLDivElement>(null)
  const { data } = useSession()
  const email = (data as any)?.user?.email as string | undefined

  const [profile, setProfile] = useState<Profile>({})
  const [loading, setLoading] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const [ghost, setGhostState] = useState(false)

  // ===== Helpers =====
  const initials = (profile.displayName || email || 'IC').slice(0, 2).toUpperCase()

  async function fetchProfile() {
    try {
      const res = await fetch('/api/profile', { cache: 'no-store' })
      const j = await res.json().catch(() => ({}))
      if (res.ok) setProfile(j.user || {})
      else setErr(j?.error || 'Chyba při načítání profilu')
    } catch {
      setErr('Síťová chyba při načítání profilu')
    }
  }

  async function saveProfile(patch: Partial<Profile>) {
    setErr(null)
    setProfile((prev) => ({ ...prev, ...patch }))
    setLoading(true)
    try {
      const res = await fetch('/api/profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...profile, ...patch }),
      })
      if (!res.ok) {
        const j = await res.json().catch(() => ({}))
        if (res.status === 409) setErr('Uživatelské jméno je obsazené.')
        else setErr(j?.error || 'Uložení selhalo.')
      }
    } finally {
      setLoading(false)
    }
  }

  async function onPickAvatar(file: File) {
    const fd = new FormData()
    fd.append('file', file)
    const up = await fetch('/api/upload', { method: 'POST', body: fd })
    if (!up.ok) {
      alert('Upload selhal')
      return
    }
    const info = await up.json()
    await saveProfile({ avatarUrl: info.url })
  }

  // ===== Effects =====
  useEffect(() => {
    if (!open) return
    fetchProfile()
    setGhostState(getGhost())
  }, [open])

  // zavření klikem mimo
  useEffect(() => {
    const h = (e: MouseEvent) => {
      if (!panelRef.current) return
      if (open && !panelRef.current.contains(e.target as Node)) onClose()
    }
    document.addEventListener('mousedown', h)
    return () => document.removeEventListener('mousedown', h)
  }, [open, onClose])

  // swipe zavření
  useEffect(() => {
    let startX = 0
    const onTouchStart = (e: TouchEvent) => (startX = e.touches[0].clientX)
    const onTouchMove = (e: TouchEvent) => {
      const dx = e.touches[0].clientX - startX
      if (dx < -60) onClose()
    }
    const el = panelRef.current
    if (!el) return
    el.addEventListener('touchstart', onTouchStart)
    el.addEventListener('touchmove', onTouchMove)
    return () => {
      el.removeEventListener('touchstart', onTouchStart)
      el.removeEventListener('touchmove', onTouchMove)
    }
  }, [open, onClose])

  return (
    <div className={`fixed inset-0 z-40 transition ${open ? 'visible' : 'invisible'}`} aria-hidden={!open}>
      {/* Backdrop */}
      <div
        className={`absolute inset-0 bg-black/60 transition-opacity ${open ? 'opacity-100' : 'opacity-0'}`}
        onClick={onClose}
      />
      {/* Panel */}
      <div
        ref={panelRef}
        className={`absolute top-0 left-0 h-full w-[88%] max-w-[440px] bg-[#0b0d10] border-r border-zinc-800 p-4 transition-transform ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* === PROFIL === */}
        <div className="flex items-start gap-3 mb-4">
          <label className="relative w-12 h-12 rounded-full bg-zinc-800 border border-zinc-700 grid place-items-center overflow-hidden cursor-pointer">
            {profile.avatarUrl ? (
              <img src={profile.avatarUrl} alt="avatar" className="w-full h-full object-cover" />
            ) : (
              <span className="text-sm">{initials}</span>
            )}
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0]
                if (f) onPickAvatar(f)
              }}
            />
          </label>

          {/* Jména */}
          <div className="min-w-0 flex-1">
            <input
              value={profile.username || ''}
              onChange={(e) => saveProfile({ username: e.target.value })}
              placeholder="@username"
              className="w-full px-2 py-1 bg-zinc-900/60 border border-zinc-700 rounded text-sm mb-1 focus:outline-none focus:border-[var(--rgsgold)]"
            />
            <input
              value={profile.displayName || ''}
              onChange={(e) => saveProfile({ displayName: e.target.value })}
              placeholder="Zobrazované jméno"
              className="w-full px-2 py-1 bg-zinc-900/60 border border-zinc-700 rounded text-sm focus:outline-none focus:border-[var(--rgsgold)]"
            />
            <div className="text-[11px] text-zinc-500 truncate mt-1">{email || '—'}</div>

            <div className="mt-2 flex items-center gap-2">
              <button
                onClick={() => signOut({ callbackUrl: '/login' })}
                className="px-2 py-1 text-[11px] rounded border border-zinc-700 hover:border-[var(--rgsgold)]"
              >
                Přepnout účet
              </button>
            </div>
          </div>
        </div>

        {/* BIO */}
        <textarea
          value={profile.bio || ''}
          onChange={(e) => saveProfile({ bio: e.target.value })}
          rows={2}
          placeholder="„Sem může přijít tvoje motto.“"
          className="w-full px-3 py-2 bg-zinc-900/70 border border-zinc-700 rounded text-sm focus:outline-none focus:border-[var(--rgsgold)] mb-3"
        />

        {/* TOGGLES */}
        <div className="flex items-center gap-3 mb-3 text-sm">
          <label className="flex items-center gap-2">
            <input type="checkbox" className="accent-[var(--rgsgold)]" /> Night
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              className="accent-[var(--rgsgold)]"
              checked={ghost}
              onChange={(e) => {
                setGhostState(e.target.checked)
                setGhost(e.target.checked)
              }}
            />
            Ghost
          </label>
        </div>

        {err && <div className="text-[12px] text-red-400 mb-2">{err}</div>}

        <hr className="border-zinc-800 my-3" />

        {/* === MENU === */}
        <nav className="flex flex-col gap-2 text-sm">
          <Link className="px-3 py-2 rounded border border-zinc-800 hover:border-[var(--rgsgold)]" href="/contacts">
            Kontakty
          </Link>
          <Link className="px-3 py-2 rounded border border-zinc-800 hover:border-[var(--rgsgold)]" href="/chat">
            Chaty
          </Link>
          <Link className="px-3 py-2 rounded border border-zinc-800 hover:border-[var(--rgsgold)]" href="/settings">
            Nastavení
          </Link>
          <Link className="px-3 py-2 rounded border border-zinc-800 hover:border-[var(--rgsgold)]" href="/invite">
            Pozvat přátele
          </Link>
          <Link className="px-3 py-2 rounded border border-zinc-800 hover:border-[var(--rgsgold)]" href="/about">
            Info & Řád
          </Link>
        </nav>

        {/* === LOGOUT === */}
        <div className="my-4">
          <button
            onClick={() => signOut({ callbackUrl: '/login' })}
            className="w-full px-3 py-2 rounded border border-zinc-800 hover:border-red-500 text-sm"
          >
            Odhlásit
          </button>
        </div>

        <div className="mt-auto pt-4 text-xs text-zinc-500">
          {loading ? 'Ukládám…' : 'v11 AETHER • © RGS'}
        </div>
      </div>
    </div>
  )
}