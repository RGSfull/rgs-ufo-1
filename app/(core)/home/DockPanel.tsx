import Link from 'next/link'
import { Brain, Users, MessageCircle, ShoppingBag, Settings } from 'lucide-react'

const items = [
  { href: '/ai', Icon: Brain, label: 'AI' },
  { href: '/contacts', Icon: Users, label: 'Kontakty' },
  { href: '/chat', Icon: MessageCircle, label: 'Chat' },
  { href: '/shop', Icon: ShoppingBag, label: 'Shop' },
  { href: '/settings', Icon: Settings, label: 'Nastavení' },
]

export default function DockPanel() {
  return (
    <div className="mt-6 grid grid-cols-5 gap-2">
      {items.map(({ href, Icon, label }) => (
        <Link
          key={href}
          href={href}
          className="rg-glass border border-zinc-800 rounded-xl py-2 flex flex-col items-center justify-center text-[11px] text-zinc-400 hover:text-[var(--rgsgold)] hover:border-[var(--rgsgold)] transition"
        >
          <Icon className="w-5 h-5 mb-1" />
          {label}
        </Link>
      ))}
    </div>
  )
}