import { prisma } from '@/lib/db'
import { requireSessionJson, ApiError, json } from '@/lib/guard'

export async function POST(_req: Request, { params }: { params: { id: string } }) {
  try {
    const { user } = await requireSessionJson()
    const meId = user.id
    const groupId = params.id
    if (!groupId) throw new ApiError(400, 'Missing id')

    const member = await prisma.membership.findUnique({ where: { userId_groupId: { userId: meId, groupId } }, select: { id: true } })
    if (!member) throw new ApiError(403, 'Forbidden')

    const last = await prisma.message.findFirst({ where: { groupId }, orderBy: { createdAt: 'desc' }, select: { id: true, createdAt: true } })
    if (!last) return json({ ok: true, seen: 0 })

    const candidates = await prisma.message.findMany({
      where: {
        groupId,
        authorId: { not: meId },
        createdAt: { lte: last.createdAt },
        seen: { none: { userId: meId } },
      },
      select: { id: true },
      take: 2000,
    })
    if (candidates.length === 0) return json({ ok: true, seen: 0 })

    await prisma.messageSeen.createMany({ data: candidates.map(m => ({ messageId: m.id, userId: meId })), skipDuplicates: true })
    return json({ ok: true, seen: candidates.length })
  } catch (e) {
    if (e instanceof ApiError) return json({ error: e.message }, { status: e.status })
    return json({ error: 'Internal error' }, { status: 500 })
  }
}
