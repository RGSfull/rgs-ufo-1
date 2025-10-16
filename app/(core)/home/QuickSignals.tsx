'use client'
import { useEffect, useState } from 'react'

export default function QuickSignals() {
  const [signals, setSignals] = useState([
    { id: 'sec', label: 'Secure link', ok: true },
    { id: 'sync', label: 'Sync', ok: true },
    { id: 'ai', label: 'AI Core', ok: true },
  ])
  useEffect(() => {
    const t = setInterval(() => {
      setSignals((s) => s.map((x) => (x.id === 'sync' ? { ...x, ok: !x.ok } : x)))
    }, 5000)
    return () => clearInterval(t)
  }, [])
  return (
    <div className="flex gap-2 flex-wrap">
      {signals.map((s) => (
        <span
          key={s.id}
          className={`text-[11px] px-2 py-1 rounded border ${
            s.ok ? 'border-zinc-700 text-zinc-400' : 'border-yellow-600 text-yellow-400'
          }`}
        >
          {s.label} {s.ok ? '• OK' : '• …'}
        </span>
      ))}
    </div>
  )
}