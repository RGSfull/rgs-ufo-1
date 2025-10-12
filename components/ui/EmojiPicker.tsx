// components/ui/EmojiPicker.tsx
'use client'

export default function EmojiPicker({
  onSelect,
  onClose,
}: {
  onSelect: (emoji: string) => void
  onClose: () => void
}) {
  // můžeš si to rozšířit o další kousky
  const emojis = ['❤️','🔥','👍','👎','😂','😮','🙏','💀','🤝','💎','🧠','⚡','🧨','🎯','🥷','🕯️']

  return (
    <div className="rg-pop">
      <div className="grid grid-cols-8 gap-1 p-1">
        {emojis.map(e => (
          <button
            key={e}
            onClick={() => { onSelect(e); onClose() }}
            className="text-lg leading-none px-1 py-1 rounded hover:bg-zinc-900"
            title={e}
          >
            {e}
          </button>
        ))}
      </div>
      <button
        onClick={onClose}
        className="w-full text-center text-[12px] px-2 py-1 mt-1 rounded border border-zinc-800 hover:border-[var(--rgsgold)]"
      >
        Zavřít
      </button>
    </div>
  )
}