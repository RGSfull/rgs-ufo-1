import { prisma } from '@/lib/db'
import { json, requireSession, ApiError } from '@/lib/guard'
import { isSuperowner } from '@/lib/rbac'

export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  try {
    const s = await requireSession()
    const uid = (s as any).user.id as string
    const supero = (s as any).user.globalRole === 'SUPEROWNER'

    const msg = await prisma.message.findUnique({
      where: { id: params.id },
      select: { id: true, authorId: true, groupId: true, deletedAt: true }
    })
    if (!msg) throw new ApiError(404, 'Message not found')

    // author může mazat vlastní; superowner vždy; zbytek povolit později přes role ve skupině
    if (!supero && msg.authorId !== uid) throw new ApiError(403, 'Forbidden')

    await prisma.message.update({
      where: { id: msg.id },
      data: { deletedAt: new Date(), deletedById: uid, content: '[deleted]' }
    })

    return json({ ok: true })
  } catch (e) {
    if (e instanceof ApiError) return json({ error: e.message }, { status: e.status })
    return json({ error: 'Internal error' }, { status: 500 })
  }
}