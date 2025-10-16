import { prisma } from '@/lib/db'
import { requireSessionJson, ApiError, json } from '@/lib/guard'

// GET /api/admin/archive/[roomId]?cursor=...&limit=...
export async function GET(req: Request, { params }: { params: { roomId: string } }) {
  try {
    const { user } = await requireSessionJson()
    if ((user as any).globalRole !== 'SUPEROWNER') throw new ApiError(403, 'Forbidden')

    const { searchParams } = new URL(req.url)
    const limit = Math.min(Number(searchParams.get('limit') ?? 200), 1000)
    const cursor = searchParams.get('cursor')

    const items = await prisma.message.findMany({
      where: { groupId: params.roomId },
      orderBy: { createdAt: 'asc' },
      take: limit,
      ...(cursor ? { skip: 1, cursor: { id: cursor } } : {}),
      select: {
        id: true,
        content: true,
        authorId: true,
        createdAt: true,
      },
    })

    const nextCursor = items.length === limit ? items[items.length - 1].id : null

    // Audit log (jednoduchý zápis, pokud model není, přeskoč try/catch)
    try {
      await (prisma as any).auditLog?.create?.({
        data: {
          userId: user.id,
          action: 'archive:read',
          meta: JSON.stringify({ roomId: params.roomId, limit, cursor, at: new Date().toISOString() }),
        },
      })
    } catch {}

    return json({ ok: true, items: items.map(i => ({
      id: i.id,
      originalId: i.id,
      roomId: params.roomId,
      authorId: i.authorId,
      text: i.content,
      createdAt: i.createdAt,
      archivedAt: new Date(),
      archivedBy: user.id,
    })), nextCursor })
  } catch (e) {
    if (e instanceof ApiError) return json({ error: e.message }, { status: e.status })
    return json({ error: 'Internal error' }, { status: 500 })
  }
}
