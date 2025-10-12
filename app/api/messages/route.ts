// app/api/messages/route.ts
import { prisma } from '@/lib/db'
import { json, ApiError, requireSession, requireGroupRole } from '@/lib/guard'

// In-memory SSE broadcaster (dev). Pro produkci nahraď Redis Pub/Sub.
const channels =
  (global as any).__sseChannels ||
  new Map<string, Set<WritableStreamDefaultWriter<string>>>()
;(global as any).__sseChannels = channels

function broadcast(groupId: string, payload: any) {
  const set = channels.get(groupId)
  if (!set) return
  const data = `data: ${JSON.stringify(payload)}\n\n`
  set.forEach(async (w: WritableStreamDefaultWriter<string>) => {
    try { await w.write(data) } catch {}
  })
}

/** Skrývání zpráv pro běžné uživatele podle TTL a „seen“.
 *  Zprávu skryj jen když:
 *   - TTL je zapnuté
 *   - zprávu viděli VŠICHNI členové roomky
 *   - uplynulo TTL od nejpozdějšího „seen“
 */
function shouldHideForNormal(
  msg: { createdAt: Date; expiresAt: Date | null; seen: { seenAt: Date }[] },
  memberCount: number,
  ttlSeconds: number | null
) {
  if (!ttlSeconds || ttlSeconds <= 0) return false
  if (msg.seen.length < memberCount) return false
  const latestSeen = msg.seen.reduce(
    (acc, s) => (s.seenAt > acc ? s.seenAt : acc),
    msg.createdAt
  )
  const hideAt = new Date(latestSeen.getTime() + ttlSeconds * 1000)
  return new Date() > hideAt
}

/** GET /api/messages?groupId=... — historie zpráv */
export async function GET(req: Request) {
  try {
    const s = await requireSession()
    const isSuper = (s as any).user.globalRole === 'SUPEROWNER'

    const { searchParams } = new URL(req.url)
    const groupId = searchParams.get('groupId') || ''
    if (!groupId) throw new ApiError(400, 'Missing groupId')

    const group = await prisma.group.findUnique({
      where: { id: groupId },
      select: { ttlSeconds: true, memberships: { select: { userId: true } } },
    })
    if (!group) throw new ApiError(404, 'Group not found')

    const memberCount = group.memberships.length
    const ttl = group.ttlSeconds ?? null

    const where: any = { groupId }
    if (!isSuper) where.deletedAt = null // soft-deleted skrýt běžným uživatelům

    const msgs = await prisma.message.findMany({
      where,
      select: {
        id: true,
        content: true,
        authorId: true,
        type: true,
        createdAt: true,
        expiresAt: true,
        mediaUrl: true,
        mediaType: true,
        mediaSize: true,
        parentId: true,
        parent: {
          select: {
            id: true,
            content: true,
            authorId: true,
            mediaUrl: true,
            mediaType: true,
          },
        },
        reactions: { select: { emoji: true, userId: true } },
        seen: { select: { userId: true, seenAt: true } },
      },
      orderBy: { createdAt: 'asc' },
      take: 500,
    })

    const filtered = isSuper
      ? msgs
      : msgs.filter((m: { createdAt: Date; expiresAt: Date | null; seen: { seenAt: Date }[] }) => !shouldHideForNormal(m, memberCount, ttl))

    return json({ messages: filtered })
  } catch (e) {
    if (e instanceof ApiError) return json({ error: e.message }, { status: e.status })
    return json({ error: 'Internal error' }, { status: 500 })
  }
}

/** POST /api/messages
 *  Body: { groupId, content?, mediaUrl?, mediaType?, mediaSize?, parentId? }
 */
export async function POST(req: Request) {
  try {
    const { groupId, content, mediaUrl, mediaType, mediaSize, parentId } =
      (await req.json().catch(() => ({}))) as {
        groupId?: string
        content?: string
        mediaUrl?: string
        mediaType?: string
        mediaSize?: number
        parentId?: string
      }

    if (!groupId || (!content && !mediaUrl)) {
      throw new ApiError(400, 'Invalid payload')
    }

    const s = await requireSession()
    const userId = (s as any).user.id as string

    // auto-join (pokud ještě nejsem člen)
    const mem = await prisma.membership.findUnique({
      where: { userId_groupId: { userId, groupId } },
    })
    if (!mem) {
      await prisma.membership.create({
        data: { userId, groupId, role: 'MEMBER' },
      })
    }

    const group = await prisma.group.findUnique({
      where: { id: groupId },
      select: { ttlSeconds: true },
    })
    const softExpiresAt = group?.ttlSeconds
      ? new Date(Date.now() + group.ttlSeconds * 1000)
      : null

    await requireGroupRole(groupId, 'MEMBER')

    const msg = await prisma.message.create({
      data: {
        groupId,
        authorId: userId,
        type: 'USER',
        content: (content ?? '').trim(),
        mediaUrl: mediaUrl ?? null,
        mediaType: mediaType ?? null,
        mediaSize: mediaSize ?? null,
        expiresAt: softExpiresAt, // skutečné skrývání řídí GET podle „seen“
        parentId: parentId ?? null,
      },
      select: {
        id: true,
        content: true,
        authorId: true,
        type: true,
        createdAt: true,
        expiresAt: true,
        mediaUrl: true,
        mediaType: true,
        mediaSize: true,
        parentId: true,
        parent: {
          select: {
            id: true,
            content: true,
            authorId: true,
            mediaUrl: true,
            mediaType: true,
          },
        },
        reactions: { select: { emoji: true, userId: true } },
        seen: { select: { userId: true, seenAt: true } },
      },
    })

    broadcast(groupId, { type: 'message:new', message: msg })
    return json({ ok: true, id: msg.id }, { status: 201 })
  } catch (e) {
    if (e instanceof ApiError) return json({ error: e.message }, { status: e.status })
    return json({ error: 'Internal error' }, { status: 500 })
  }
}