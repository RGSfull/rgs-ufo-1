'use client'
import { useEffect, useRef, useState } from 'react'

export default function Dropdown({
  button,
  children,
  align = 'right',
}: {
  button: React.ReactNode
  children: React.ReactNode
  align?: 'left' | 'right'
}) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onClick)
    return () => document.removeEventListener('mousedown', onClick)
  }, [])

  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen(v => !v)}>{button}</button>
      {open && (
        <div
          className={`absolute z-50 mt-2 min-w-[180px] rounded-xl border border-zinc-800 bg-zinc-950/95 text-sm backdrop-blur shadow-xl ${align === 'right' ? 'right-0' : 'left-0'}`}
        >
          {children}
        </div>
      )}
    </div>
  )
}