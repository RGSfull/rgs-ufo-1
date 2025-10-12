'use client'
export default function Fab({ onClick }: { onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      aria-label="Compose"
      className="fixed bottom-5 right-5 z-30 w-14 h-14 rounded-full bg-[var(--rgsgold)] text-black shadow-xl hover:brightness-110"
    >
      ✎
    </button>
  )
}
