import { prisma } from '@/lib/db'
import { json, requireSessionJson, ApiError } from '@/lib/guard'

// POST { emoji } -> přidá/“překlikne“ reakci (toggle = přidat; znovu = smazat)
export async function POST(req: Request, { params }: { params: { id: string } }) {
  try {
    const { user } = await requireSessionJson()
    const uid = user.id

    const rawBody = await req.json().catch(() => null)
    const { emoji } = (rawBody && typeof rawBody === 'object' ? rawBody : {}) as { emoji?: string }
    if (!emoji || emoji.length > 8) throw new ApiError(400, 'Invalid emoji')

    const msg = await prisma.message.findUnique({ where: { id: params.id }, select: { id: true, groupId: true } })
    if (!msg) throw new ApiError(404, 'Message not found')

    // toggle
    const existing = await prisma.messageReaction.findUnique({
      where: { messageId_userId_emoji: { messageId: msg.id, userId: uid, emoji } }
    })

    if (existing) {
      await prisma.messageReaction.delete({ where: { id: existing.id } })
    } else {
      await prisma.messageReaction.create({ data: { messageId: msg.id, userId: uid, emoji } })
    }

    // vrátíme agregaci
    const counts = await prisma.messageReaction.groupBy({
      by: ['emoji'], where: { messageId: msg.id }, _count: { emoji: true }
    })
  const reactions = counts.map((c: { emoji: string; _count: { emoji: number } }) => ({ emoji: c.emoji, count: c._count.emoji }))
    return json({ ok: true, reactions })
  } catch (e) {
    if (e instanceof ApiError) return json({ error: e.message }, { status: e.status })
    return json({ error: 'Internal error' }, { status: 500 })
  }
}

// DELETE -> smaže všechny moje reakce na zprávu (nepovinné)
export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  try {
    const { user } = await requireSessionJson()
    const uid = user.id
    await prisma.messageReaction.deleteMany({ where: { messageId: params.id, userId: uid } })
    return json({ ok: true })
  } catch (e) {
    if (e instanceof ApiError) return json({ error: e.message }, { status: e.status })
    return json({ error: 'Internal error' }, { status: 500 })
  }
}