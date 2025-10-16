export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

import { NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { requireSessionJson } from '@/lib/guard'

const ALLOWED = new Set(['❤️','🔥','🫵'])

export async function POST(req: Request) {
  const { user } = await requireSessionJson()
  const me = user.id
  const { messageId, emoji } = await req.json().catch(() => ({} as any)) as { messageId?: string; emoji?: string }
  if (!messageId || !emoji || !ALLOWED.has(emoji)) return NextResponse.json({ error: 'Bad payload' }, { status: 400 })

  const dm = await (prisma as any).dmMessage.findUnique({ where: { id: messageId }, select: { id: true, threadId: true } })
  if (!dm) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const exists = await (prisma as any).dmMessageReaction.findFirst({ where: { messageId, userId: me, emoji }, select: { id: true } }).catch(() => null)
  let on = false
  if (exists) {
    await (prisma as any).dmMessageReaction.delete({ where: { id: exists.id } })
    on = false
  } else {
    await (prisma as any).dmMessageReaction.create({ data: { messageId, userId: me, emoji } })
    on = true
  }
  try { (globalThis as any).io?.to?.(`dm:${dm.threadId}`)?.emit?.('message:react', { threadId: dm.threadId, messageId, emoji, by: me, on }) } catch {}
  return NextResponse.json({ ok: true, on })
}
