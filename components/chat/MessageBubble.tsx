export type Message = {
  id: number | string
  text: string
  time?: string
  me?: boolean
}

export default function MessageBubble({ msg }: { msg: Message }) {
  return (
    <div className={`max-w-[75%] px-3 py-2 rounded-lg border border-white/10 text-sm whitespace-pre-wrap ${msg.me ? 'ml-auto bg-white/10' : 'bg-white/5'}`}>
      <div>{msg.text}</div>
      {msg.time && <div className="mt-1 text-[10px] opacity-60">{msg.time}</div>}
    </div>
  )
}
