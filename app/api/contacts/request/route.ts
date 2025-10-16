import { prisma } from '@/lib/db'
import { json, requireSession, ApiError } from '@/lib/guard'

export async function POST(req: Request) {
  try {
    const s = await requireSession()
    const myId = (s as any).user.id as string
    const { targetId } = await req.json().catch(()=> ({})) as { targetId?: string }
    if (!targetId || targetId === myId) throw new ApiError(400, 'Invalid target')

    const existing = await prisma.contact.findFirst({ where: { requesterId: myId, targetId } })
    if (existing) {
      await prisma.contact.update({ where: { id: existing.id }, data: { status: 'PENDING' } })
    } else {
      await prisma.contact.create({ data: { requesterId: myId, targetId, status: 'PENDING' } })
    }
    return json({ ok: true })
  } catch (e:any) {
    if (e instanceof ApiError) return json({ error: e.message }, { status: e.status })
    return json({ error: 'Internal error' }, { status: 500 })
  }
}
