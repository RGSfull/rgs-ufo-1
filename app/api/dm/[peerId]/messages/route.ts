export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'
import { prisma } from '@/lib/db'
import { requireSessionJson, ApiError, json } from '@/lib/guard'
import { ensureDmGroup, findDmGroupId } from '@/lib/dm'

export async function GET(_req: Request, { params }: { params: { peerId: string } }) {
  try {
    const { user } = await requireSessionJson()
    const meId = user.id
    const peerId = params.peerId

    if (!peerId || peerId === meId) {
      return json({ me: meId, peer: null, messages: [] })
    }

    const peer = await prisma.user.findUnique({
      where: { id: peerId },
      select: { id: true, displayName: true, email: true, avatarUrl: true },
    })
    if (!peer) return json({ me: meId, peer: null, messages: [] })

    const group = await findDmGroupId(meId, peerId)
    if (!group) {
      // Ještě žádný DM mezi těmito uživateli
      return json({ me: meId, peer, messages: [] })
    }

    const now = new Date()
    const msgs = await prisma.message.findMany({
      where: {
        groupId: group,
        OR: [
          { expiresAt: null },
          { expiresAt: { gt: now } },
        ],
      },
      orderBy: { createdAt: 'asc' },
      select: { id: true, content: true, authorId: true, createdAt: true, expiresAt: true },
      take: 500,
    })

    return json({
      me: meId,
      peer: {
        id: peer.id,
        name: peer.displayName || null,
        email: peer.email,
        avatarUrl: peer.avatarUrl || null,
      },
      messages: msgs.map(m => ({
        id: m.id,
        text: m.content,
        senderId: m.authorId,
        createdAt: m.createdAt,
        expiresAt: m.expiresAt,
      })),
    })
  } catch (e) {
    if (e instanceof ApiError) return json({ error: e.message }, { status: e.status })
    return json({ error: 'Internal error' }, { status: 500 })
  }
}

export async function POST(req: Request, { params }: { params: { peerId: string } }) {
  try {
    const { user } = await requireSessionJson()
    const meId = user.id
    const peerId = params.peerId
    if (!peerId || peerId === meId) throw new ApiError(400, 'Invalid peerId')

    const body = await req.json().catch(() => null) as { text?: string }
    const text = body?.text?.trim()
    if (!text) throw new ApiError(400, 'Text required')

    // Najdi nebo vytvoř DM group
    const groupId = await ensureDmGroup(meId, peerId)

  // Zjisti TTL pro tuto groupu (db sloupec: messageTtlSeconds)
  const group = await prisma.group.findUnique({ where: { id: groupId }, select: { messageTtlSeconds: true } as any } as any)
  const ttl = Number(((group as any)?.messageTtlSeconds ?? (group as any)?.ttlSeconds) ?? 0)
    const expiresAt = ttl > 0 ? new Date(Date.now() + ttl * 1000) : null

    const msg = await prisma.message.create({
      data: { groupId, authorId: meId, content: text, type: 'USER', expiresAt },
      select: { id: true, content: true, authorId: true, createdAt: true, expiresAt: true },
    })

    return json({ message: { id: msg.id, text: msg.content, senderId: msg.authorId, createdAt: msg.createdAt, expiresAt: msg.expiresAt } }, { status: 201 })
  } catch (e) {
    if (e instanceof ApiError) return json({ error: e.message }, { status: e.status })
    return json({ error: 'Internal error' }, { status: 500 })
  }
}
