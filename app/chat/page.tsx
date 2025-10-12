'use client'

import { useEffect, useState } from 'react'
import TopBar from '@/app/components/layout/TopBar'
import SideDrawer from '@/app/components/layout/SideDrawer'
import Fab from '@/app/components/layout/Fab'
import ActionSheet from '@/app/components/layout/ActionSheet'
import SearchOverlay from '@/app/components/layout/SearchOverlay'

type Room = {
  id: string
  name: string
  nameForMe: string
  isChannel: boolean
  createdAt: string
  preview: string | null
  previewAt: string | null
  unreadCount: number
}

export default function ChatListPage() {
  const [drawer, setDrawer] = useState(false)
  const [sheet, setSheet] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)

  const [rooms, setRooms] = useState<Room[]>([])
  const [loading, setLoading] = useState(true)

  // načti skupiny z API
  async function load(q: string = '') {
    setLoading(true)
    try {
      const res = await fetch('/api/groups', { cache: 'no-store' })
      if (!res.ok) throw new Error('Chyba při načítání skupin')
      const j = await res.json()
      let list: Room[] = j.groups || []
      if (q) {
        const qq = q.toLowerCase()
        list = list.filter((r: Room) => r.nameForMe?.toLowerCase().includes(qq) || r.name?.toLowerCase().includes(qq))
      }
      setRooms(list)
    } catch (e) {
      console.error(e)
      setRooms([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  return (
    <main className="min-h-dvh text-white rg-bg">
      {/* horní panel */}
      <TopBar
        onMenu={() => setDrawer(true)}
        onSearch={(q: string) => load(q)}
        onOpenSearch={() => setSearchOpen(true)}
      />

      {/* seznam chatů */}
      <div className="mx-auto max-w-[480px] px-3 py-3">
        {loading ? (
          <div className="text-zinc-400 text-sm">Načítám…</div>
        ) : rooms.length === 0 ? (
          <div className="text-zinc-400 text-sm">
            Žádné místnosti k zobrazení.
          </div>
        ) : (
          <ul className="flex flex-col">
            {rooms.map((r) => (
              <li key={r.id}>
                <a
                  href={`/chat/${r.id}`}
                  className="flex items-center gap-3 py-3 border-b border-zinc-800 hover:bg-zinc-900/30 transition-colors"
                >
                  {/* avatar / sigil */}
                  <div className="w-12 h-12 rounded-full bg-zinc-800 border border-zinc-700 grid place-items-center text-[var(--rgsgold)]">
                    🜂
                  </div>

                  {/* texty */}
                  <div className="min-w-0 grow">
                    <div className="flex items-center justify-between">
                      <div className="font-medium truncate">
                        {r.nameForMe || r.name}
                      </div>
                      <div className="text-[11px] text-zinc-500">
                        {r.previewAt
                          ? new Date(r.previewAt).toLocaleTimeString()
                          : ''}
                      </div>
                    </div>
                    <div className="text-[12px] text-zinc-400 truncate">
                      {r.preview || (r.isChannel ? 'Channel' : 'Group')}
                    </div>
                  </div>

                  {/* počet nepřečtených */}
                  {r.unreadCount > 0 && (
                    <span className="ml-2 text-[11px] px-2 py-0.5 rounded-full bg-[var(--rgsgold)] text-black">
                      {r.unreadCount}
                    </span>
                  )}
                </a>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* plovoucí tlačítko */}
      <Fab onClick={() => setSheet(true)} />

      {/* spodní panel "Nový..." */}
      <ActionSheet
        open={sheet}
        onClose={() => setSheet(false)}
        onCreate={(type: 'contact' | 'group' | 'channel' | 'shop') => {
          setSheet(false)
          // TODO: přidej reálné akce
          alert(`(demo) vytvořit: ${type}`)
        }}
      />

      {/* levý drawer */}
      <SideDrawer open={drawer} onClose={() => setDrawer(false)} />

      {/* overlay hledání */}
      <SearchOverlay open={searchOpen} onClose={() => setSearchOpen(false)} />
    </main>
  )
}