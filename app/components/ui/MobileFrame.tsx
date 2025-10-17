"use client"
import { ReactNode } from 'react'

interface MobileFrameProps {
  header?: ReactNode
  children: ReactNode
}

export default function MobileFrame({ header, children }: MobileFrameProps) {
  return (
    <div className="min-h-dvh flex flex-col rg-bg text-white">
      <div className="sticky top-0 z-10 border-b border-white/10 bg-zinc-950/70 backdrop-blur supports-[backdrop-filter]:bg-zinc-950/50 px-3 py-2">
        {header}
      </div>
      <div className="flex-1 flex flex-col">
        {children}
      </div>
    </div>
  )
}
