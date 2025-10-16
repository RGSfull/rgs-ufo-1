'use client'
export default function ActionSheet({
  open,
  onClose,
  onCreate,
}: {
  open: boolean
  onClose: () => void
  onCreate: (type: 'contact' | 'group' | 'channel' | 'shop') => void
}) {
  return (
    <div className={`fixed inset-0 z-40 ${open ? 'visible' : 'invisible'}`}>
      <div className={`absolute inset-0 bg-black/60 transition-opacity ${open ? 'opacity-100' : 'opacity-0'}`} onClick={onClose} />
      <div className={`absolute bottom-0 left-0 right-0 mx-auto max-w-[480px] rounded-t-2xl border border-zinc-800 bg-[#0b0d10] p-4 transition-transform ${open ? 'translate-y-0' : 'translate-y-full'}`}>
        <div className="text-sm text-zinc-400 mb-2">Nový…</div>
        <div className="grid grid-cols-2 gap-3">
          <button onClick={() => onCreate('contact')} className="px-3 py-2 rounded border border-zinc-700 hover:border-[var(--rgsgold)]">Kontakt</button>
          <button onClick={() => onCreate('group')} className="px-3 py-2 rounded border border-zinc-700 hover:border-[var(--rgsgold)]">Skupina</button>
          <button onClick={() => onCreate('channel')} className="px-3 py-2 rounded border border-zinc-700 hover:border-[var(--rgsgold)]">Kanál</button>
          <button onClick={() => onCreate('shop')} className="px-3 py-2 rounded border border-zinc-700 hover:border-[var(--rgsgold)]">Shop</button>
        </div>
        <button onClick={onClose} className="mt-3 w-full px-3 py-2 rounded bg-[var(--rgsgold)] text-black hover:brightness-110">
          Zavřít
        </button>
      </div>
    </div>
  )
}
