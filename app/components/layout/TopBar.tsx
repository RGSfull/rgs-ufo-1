// components/layout/TopBar.tsx
'use client'

import Link from 'next/link'
import { useMenu } from '@/app/providers/MenuProvider'

export default function TopBar({
  onOpenSearch,
}: {
  onOpenSearch: () => void
}) {
  const { toggle } = useMenu()
  return (
    <header className="sticky top-0 z-20 bg-[#0b0d10]/90 backdrop-blur border-b border-zinc-800">
      <div className="mx-auto max-w-[480px] px-3 py-2 flex items-center gap-2">
        {/* MENU */}
        <button
          onClick={toggle}
          className="w-9 h-9 grid place-items-center rounded-lg border border-zinc-800 hover:border-[var(--rgsgold)]"
          aria-label="Menu"
        >
          <div className="w-5 h-[2px] bg-zinc-300 mb-[3px]" />
          <div className="w-5 h-[2px] bg-zinc-300 mb-[3px]" />
          <div className="w-5 h-[2px] bg-zinc-300" />
        </button>

        {/* LOGO / TITLE → vždy na /chat */}
        <Link href="/chat" className="text-lg font-semibold tracking-widest rg-gold-text select-none">
          INNER CIRCLE
        </Link>

        {/* AKCE VPRAVO */}
        <div className="ml-auto flex items-center gap-2">
          <button
            onClick={onOpenSearch}
            className="w-9 h-9 grid place-items-center rounded-lg border border-zinc-800 hover:border-[var(--rgsgold)]"
            aria-label="Search"
            title="Hledat"
          >
            🔎
          </button>

          {/* Mozek → link na /ai */}
          <Link href="/ai" title="AI Core" className="w-9 h-9 grid place-items-center rounded-lg border border-zinc-800 hover:border-[var(--rgsgold)] select-none">
            🧠
          </Link>
        </div>
      </div>
    </header>
  )
}