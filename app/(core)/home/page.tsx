import ConversationsList from '@/components/ConversationsList'

export default function HomePage() {
  return (
    <main className="p-4">
      <h1 className="text-xl font-semibold mb-4">Konverzace</h1>
      <ConversationsList />
    </main>
  )
}