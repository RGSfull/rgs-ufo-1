import { prisma } from '@/lib/db'
import { json, requireSession, ApiError } from '@/lib/guard'

export async function POST(req: Request) {
  try {
    const s = await requireSession()
    const myId = (s as any).user.id as string
    const { fromId } = await req.json().catch(()=> ({})) as { fromId?: string }
    if (!fromId || fromId === myId) throw new ApiError(400, 'Invalid fromId')

    const row = await prisma.contact.findFirst({ where: { requesterId: fromId, targetId: myId } })
    if (!row || row.status !== 'PENDING') throw new ApiError(404, 'Pending request not found')

    await prisma.contact.delete({ where: { id: row.id } })
    return json({ ok: true })
  } catch (e:any) {
    if (e instanceof ApiError) return json({ error: e.message }, { status: e.status })
    return json({ error: 'Internal error' }, { status: 500 })
  }
}
