"use client"
import { useEffect, useRef } from 'react'
import MessageBubble, { type Message } from './MessageBubble'

export default function MessageList({ initial }: { initial: Message[] }) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    ref.current?.scrollTo({ top: ref.current.scrollHeight })
  }, [initial])

  const reply = (msg: Message) => {
    const ev: CustomEvent<{ msg: Message }> = new CustomEvent('rgs-reply', { detail: { msg } })
    window.dispatchEvent(ev)
  }

  return (
    <div ref={ref} className="h-[50vh] overflow-y-auto flex flex-col gap-2 p-2 rounded-lg border border-white/10">
      {initial.map(m => (
        <div key={m.id} onDoubleClick={() => reply(m)}>
          <MessageBubble msg={m} />
        </div>
      ))}
    </div>
  )
}
