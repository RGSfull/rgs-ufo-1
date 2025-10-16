 'use client'

import { useEffect, useRef, useState } from 'react'
import { Pencil, Star, Cog } from 'lucide-react'
import { useRouter, usePathname, useSearchParams } from 'next/navigation'
import { signOut } from 'next-auth/react'
import { useAuth } from '@/lib/useAuth'
import Link from 'next/link'
import Image from 'next/image'
import Avatar from '@/components/ui/Avatar'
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
  const { user, status, isAuthed } = useAuth()
  const email = isAuthed ? user?.email ?? undefined : undefined

  const [profile, setProfile] = useState<Profile>({})
  const [loading, setLoading] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const [ghost, setGhostState] = useState(false)
  const router = useRouter()
  const pathname = usePathname()
  const sp = useSearchParams()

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
        {/* HEADER – avatar nahoře, textový blok pod ním, vše lícuje vlevo s avatarem */}
        <div className="px-4 pt-6 pb-3">
          {/* 1) Řádek avatar + rating vpravo */}
          <div className="flex items-start justify-between">
            {/* Avatar – o trochu větší */}
            <Avatar src={profile?.avatarUrl} fallback={profile?.displayName ?? email ?? 'U'} size={72} />

            {/* ⭐ hodnocení – necháváme beze změny (VendorBadge obsahuje Star + čísla) */}
            <div className="flex items-center gap-1 shrink-0 whitespace-nowrap opacity-90">
              <VendorBadge userId={user?.id ?? ''} />
            </div>
          </div>

          {/* 2) Textový blok pod avatarem – lícuje s jeho levou hranou */}
          <div className="mt-3">
            {/* Jméno + malá tužka (jen outline ikona) v jedné řadě */}
            <div className="flex items-baseline gap-2 min-w-0">
              <h2 className="truncate text-[1.1rem] font-semibold leading-[1.15] text-white/90">
                {profile?.displayName ?? email}
              </h2>

              {/* ✏️ jen outline (žádné kolečko) */}
              <button
                aria-label="Upravit osobní údaje"
                title="Upravit osobní údaje"
                onClick={() => {
                  const q = new URLSearchParams(sp?.toString() ?? '')
                  q.set('profile', 'edit')
                  router.push(`${pathname}?${q.toString()}`, { scroll: false })
                }}
                className="p-0 inline-flex items-center text-[#E7006F] hover:text-[#ff2a92] active:opacity-90 transition"
              >
                <Pencil className="w-4 h-4 stroke-current" />
              </button>
            </div>

            {/* E-mail – menší, blízko jménu, nikdy nepřeteče */}
            <div className="mt-0.5 text-[0.9rem] text-white/75 truncate">{email}</div>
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

        {/* ŘÁDEK: Night / Ghost + ⚙️ zcela vpravo */}
        <div className="px-4 mt-1 mb-3">
          <div className="flex items-center justify-between">
            {/* levá část: přepínače */}
            <div className="flex items-center gap-5">
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={false} onChange={() => {}} />
                <span>Night</span>
              </label>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={ghost} onChange={(e) => { setGhostState(e.target.checked); setGhost(e.target.checked); }} />
                <span>Ghost</span>
              </label>
            </div>

            {/* pravá část: ozubené kolo – malý button, lícuje s okrajem panelu */}
            <button
              aria-label="Nastavení profilu"
              title="Nastavení profilu"
              onClick={() => router.push('/settings/profile')}
              className="grid place-items-center h-6 w-6 md:h-7 md:w-7 rounded-full text-[#E7006F] border border-[#E7006F]/40 hover:bg-[#E7006F]/10 active:scale-95 transition shrink-0 mr-[2px]"
            >
              <Cog className="w-3.5 h-3.5 md:w-4 md:h-4" />
            </button>
          </div>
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

function VendorBadge({ userId }:{ userId:string }){
  const [data, setData] = useState<{average:string, count:number}|null>(null);
  useEffect(()=>{
    if(!userId) return;
    fetch(`/api/vendor/ratings?userId=${userId}`,{cache:"no-store"}).then(r=>r.json()).then(j=>setData(j)).catch(()=>{});
  },[userId]);
  if (!data) return null;
  return (
    <Link href={`/profile/${userId}`} className="flex items-center gap-1 text-sm opacity-80 hover:opacity-100">
      <Star className="w-4 h-4 fill-[#E7006F] stroke-[#E7006F]" />
      <span>{data.average}</span>
      <span className="opacity-60">({data.count})</span>
    </Link>
  );
}