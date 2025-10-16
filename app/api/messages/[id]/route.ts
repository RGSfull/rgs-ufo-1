export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

import { prisma } from '@/lib/db'
import { json, requireSessionJson, ApiError } from '@/lib/guard'
import { isSuperowner } from '@/lib/rbac'

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  try {
    const { user } = await requireSessionJson()
    const me = user.id
    const body = await req.json().catch(() => ({} as any)) as { content?: string }
    const content = String(body?.content ?? '').trim()
    if (!content) throw new ApiError(400, 'Bad payload')

    const m = await (prisma as any).dmMessage.findUnique({ where: { id: params.id }, select: { id: true, authorId: true, threadId: true } })
    if (!m) throw new ApiError(404, 'Not found')
    if (m.authorId !== me) throw new ApiError(403, 'Forbidden')

  const updated = await (prisma as any).dmMessage.update({ where: { id: params.id }, data: { content, editedAt: new Date() } })
  try { (globalThis as any).io?.to?.(`dm:${m.threadId}`)?.emit?.('message:edit', { threadId: m.threadId, id: m.id, content: updated.content, editedAt: updated.editedAt }) } catch {}
    return json({ ok: true, message: { id: updated.id, text: updated.content, editedAt: updated.editedAt } })
  } catch (e) {
    if (e instanceof ApiError) return json({ error: e.message }, { status: e.status })
    return json({ error: 'Internal error' }, { status: 500 })
  }
}

export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  try {
    const { user } = await requireSessionJson()
    const uid = user.id
    const superowner = isSuperowner(user.globalRole)

    // Try DM first
    const dm = await (prisma as any).dmMessage.findUnique({ where: { id: params.id }, select: { id: true, authorId: true, threadId: true } })
    if (dm) {
      if (!superowner && dm.authorId !== uid) throw new ApiError(403, 'Forbidden')
  await (prisma as any).dmMessage.update({ where: { id: dm.id }, data: { deletedAt: new Date() } })
  try { (globalThis as any).io?.to?.(`dm:${dm.threadId}`)?.emit?.('message:delete', { threadId: dm.threadId, id: dm.id }) } catch {}
      try { (globalThis as any).io?.emit?.('conversations:update', { threadId: dm.threadId }) } catch {}
      return json({ ok: true })
    }

    // Fallback group legacy
    const msg = await prisma.message.findUnique({ where: { id: params.id }, select: { id: true, authorId: true, groupId: true, deletedAt: true } })
    if (!msg) throw new ApiError(404, 'Message not found')
    if (!superowner && msg.authorId !== uid) throw new ApiError(403, 'Forbidden')
    await prisma.message.update({ where: { id: msg.id }, data: { deletedAt: new Date(), deletedById: uid, content: '[deleted]' } })
    return json({ ok: true })
  } catch (e) {
    if (e instanceof ApiError) return json({ error: e.message }, { status: e.status })
    return json({ error: 'Internal error' }, { status: 500 })
  }
}