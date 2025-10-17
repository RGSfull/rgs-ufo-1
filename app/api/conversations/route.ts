export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

import { NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { requireSessionJson } from '@/lib/guard'

export async function GET() {
  const { user } = await requireSessionJson()
  const me = user.id

  const threads = await (prisma as any).dmThread.findMany({
    where: { OR: [{ aUserId: me }, { bUserId: me }] },
    select: { id: true, aUserId: true, bUserId: true },
  })

  const now = new Date()
  const items = await Promise.all(threads.map(async (t: any) => {
    const peerId = t.aUserId === me ? t.bUserId : t.aUserId
    const peer = await prisma.user.findUnique({ where: { id: peerId }, select: { id: true, displayName: true, email: true } })
    const last = await (prisma as any).dmMessage.findFirst({
      where: { threadId: t.id, deletedAt: null, OR: [{ expiresAt: null }, { expiresAt: { gt: now } }] },
      orderBy: { createdAt: 'desc' },
      select: { id: true, content: true, createdAt: true, authorId: true },
    })
    const unread = await (prisma as any).dmMessage.count({
      where: {
        threadId: t.id,
        authorId: { not: me },
        deletedAt: null,
        OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
        receipts: { none: { userId: me, status: 'READ' } },
      },
    })
    return { threadId: t.id, peer: { id: peer?.id ?? peerId, label: peer?.displayName || peer?.email || peerId }, last, unread }
  }))

  items.sort((a, b) => {
    const ta = a.last ? new Date(a.last.createdAt).getTime() : 0
    const tb = b.last ? new Date(b.last.createdAt).getTime() : 0
    return tb - ta
  })

  return NextResponse.json({ items })
}
