"use client"

import { ReactNode, useEffect, useState } from "react"
import { useAuth } from "@/lib/useAuth"

type Props = {
  children: ReactNode
  fallback?: ReactNode
  unauthenticated?: ReactNode
  onAuthedMount?: () => void
}

export default function AuthGate({
  children,
  fallback = <div className="p-6 text-sm opacity-80">Načítám session…</div>,
  unauthenticated = <div className="p-6">Nepřihlášen — pokračuj přes <a href="/login" className="underline">/login</a>.</div>,
  onAuthedMount,
}: Props) {
  const { isAuthed, status } = useAuth()
  const loading = status === 'loading'
  const [mounted, setMounted] = useState(false)

  useEffect(() => { setMounted(true) }, [])
  useEffect(() => { if (mounted && isAuthed && onAuthedMount) onAuthedMount() }, [mounted, isAuthed, onAuthedMount])

  if (!mounted || loading) return <div className="contents">{fallback}</div>
  if (!isAuthed) return <div className="contents">{unauthenticated}</div>
  return <div className="contents">{children}</div>
}
