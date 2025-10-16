import { ApiError, requireSuperowner } from '@/lib/guard'
import { prisma } from '@/lib/db'
import { redirect } from 'next/navigation'

export default async function AdminPage() {
  try {
    await requireSuperowner()
  } catch (error) {
    if (error instanceof ApiError) redirect('/home')
    throw error
  }

  const groups = await prisma.group.findMany({
    select: { id:true, name:true, isChannel:true, createdAt:true },
    orderBy: { createdAt:'desc' }, take: 50
  })

  return (
    <main className="min-h-dvh text-white p-6">
      <h1 className="text-2xl mb-4">Admin — export konverzací</h1>
      <ul className="space-y-2">
        {groups.map(g => (
          <li key={g.id} className="p-3 rounded-xl bg-zinc-900 border border-zinc-800 flex items-center justify-between">
            <div>
              <div className="font-medium">{g.name}</div>
              <div className="text-xs text-zinc-400">{g.isChannel ? 'Veřejné' : 'Soukromé'}</div>
            </div>
            <form action={`/admin/export?groupId=${g.id}`} method="get">
              <button className="text-xs px-2 py-1 rounded bg-zinc-800 border border-zinc-700 hover:border-[var(--rgsgold)]">
                Stáhnout JSON
              </button>
            </form>
          </li>
        ))}
      </ul>
    </main>
  )
}