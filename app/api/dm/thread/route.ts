export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

import { NextResponse } from 'next/server'
import { requireSessionJson } from '@/lib/guard'
import { ensureDmThread, dmKey } from '@/lib/dm'
import { prisma } from '@/lib/db'

export async function GET(req: Request) {
  const { user } = await requireSessionJson()
  const me = user.id
  const url = new URL(req.url)
  const peerId = url.searchParams.get('peerId')
  const create = url.searchParams.get('create') === '1'
  if (!peerId) return NextResponse.json({ error: 'Missing peerId' }, { status: 400 })

  if (create) {
    // sanity: peer musí být existující user a nesmí být já sám
    if (peerId === me) return NextResponse.json({ error: 'Invalid peerId' }, { status: 400 })
    const exists = await prisma.user.findUnique({ where: { id: peerId }, select: { id: true } })
    if (!exists) return NextResponse.json({ error: 'Peer not found' }, { status: 404 })
    const t = await ensureDmThread(me, peerId)
    return NextResponse.json({ threadId: t.id, key: dmKey(me, peerId) })
  }
  const key = dmKey(me, peerId)
  const t = await (prisma as any).dmThread.findUnique({ where: { key }, select: { id: true } })
  return NextResponse.json({ threadId: t?.id ?? null, key })
}
