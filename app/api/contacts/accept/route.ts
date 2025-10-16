import { prisma } from '@/lib/db'
import { json, requireSession, ApiError } from '@/lib/guard'

export async function POST(req: Request) {
  try {
    const s = await requireSession()
    const myId = (s as any).user.id as string
    const { fromId } = await req.json().catch(()=> ({})) as { fromId?: string }
    if (!fromId || fromId === myId) throw new ApiError(400, 'Invalid fromId')

    const reqRow = await prisma.contact.findFirst({ where: { requesterId: fromId, targetId: myId } })
    if (!reqRow || reqRow.status !== 'PENDING') throw new ApiError(404, 'Request not found')

    const other = await prisma.contact.findFirst({ where: { requesterId: myId, targetId: fromId } })
    if (other) {
      await prisma.$transaction([
        prisma.contact.update({ where: { id: reqRow.id }, data: { status: 'CONFIRMED' } }),
        prisma.contact.update({ where: { id: other.id }, data: { status: 'CONFIRMED' } })
      ])
    } else {
      await prisma.$transaction([
        prisma.contact.update({ where: { id: reqRow.id }, data: { status: 'CONFIRMED' } }),
        prisma.contact.create({ data: { requesterId: myId, targetId: fromId, status: 'CONFIRMED' } })
      ])
    }

    return json({ ok: true })
  } catch (e:any) {
    if (e instanceof ApiError) return json({ error: e.message }, { status: e.status })
    return json({ error: 'Internal error' }, { status: 500 })
  }
}
