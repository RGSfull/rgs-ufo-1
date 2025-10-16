'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Brain, Users, MessageCircle, ShoppingBag, Settings } from 'lucide-react'

const items = [
  { href: '/ai', Icon: Brain, label: 'AI' },
  { href: '/contacts', Icon: Users, label: 'Kontakty' },
  { href: '/chat', Icon: MessageCircle, label: 'Chat' },
  { href: '/shop', Icon: ShoppingBag, label: 'Shop' },
  { href: '/settings', Icon: Settings, label: 'Nastavení' },
]

export default function BottomDock() {
  const pathname = usePathname() || '/home'
  return (
    <nav className="sticky bottom-2 mx-auto w-full max-w-md">
      <div className="rg-dock px-2 py-1 flex items-center justify-between">
        {items.map(({ href, Icon, label }) => {
          const active = pathname.startsWith(href)
          return (
            <Link
              key={href}
              href={href}
              className={`flex flex-col items-center gap-1 px-3 py-2 text-xs ${active ? 'rg-active' : ''}`}
              title={label}
            >
              <Icon className={`w-6 h-6 ${active ? 'text-[var(--rgsgold)]' : 'text-zinc-300'}`} />
              <span className={active ? 'text-[var(--rgsgold)]' : 'text-zinc-400'}>{label}</span>
            </Link>
          )
        })}
      </div>
    </nav>
  )
}