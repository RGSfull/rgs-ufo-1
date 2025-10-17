export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

import { NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { requireSessionJson } from '@/lib/guard'

export async function POST(req: Request) {
  const { user } = await requireSessionJson()
  const me = user.id
  const body = await req.json().catch(() => ({} as any)) as { threadId?: string; upToMessageId?: string; messageIds?: string[] }

  if (Array.isArray(body?.messageIds) && body.messageIds.length) {
    const msgs = await (prisma as any).dmMessage.findMany({ where: { id: { in: body.messageIds }, authorId: { not: me } }, select: { id: true } })
    if (!msgs.length) return NextResponse.json({ ok: true, count: 0 })
    await (prisma as any).messageReceipt.createMany({ data: msgs.map((m: any) => ({ messageId: m.id, userId: me, status: 'READ' })), skipDuplicates: true })
    try { (globalThis as any).io?.emit?.('conversations:update', {}) } catch {}
    return NextResponse.json({ ok: true, count: msgs.length })
  }

  const threadId = String(body?.threadId || '')
  if (!threadId) return NextResponse.json({ error: 'Missing threadId/messageIds' }, { status: 400 })

  let boundary: Date | null = null
  if (body?.upToMessageId) {
    const upTo = await (prisma as any).dmMessage.findUnique({ where: { id: body.upToMessageId }, select: { createdAt: true, threadId: true } })
    if (!upTo || upTo.threadId !== threadId) return NextResponse.json({ error: 'Invalid upToMessageId' }, { status: 400 })
    boundary = upTo.createdAt
  }

  const now = new Date()
  const toRead = await (prisma as any).dmMessage.findMany({
    where: {
      threadId,
      authorId: { not: me },
      deletedAt: null,
      OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
      ...(boundary ? { createdAt: { lte: boundary } } : {}),
      receipts: { none: { userId: me, status: 'READ' } },
    },
    select: { id: true },
  })
  if (!toRead.length) return NextResponse.json({ ok: true, count: 0 })
  await (prisma as any).messageReceipt.createMany({ data: toRead.map((m: any) => ({ messageId: m.id, userId: me, status: 'READ' })), skipDuplicates: true })
  try {
    (globalThis as any).io?.emit?.('conversations:update', { threadId })
    ;(globalThis as any).io?.to?.(`dm:${threadId}`)?.emit?.('message:read', { threadId, count: toRead.length, by: me })
  } catch {}
  return NextResponse.json({ ok: true, count: toRead.length })
}
