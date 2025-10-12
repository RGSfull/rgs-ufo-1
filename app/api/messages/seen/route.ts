import { prisma } from '@/lib/db'
import { json, requireSession, ApiError } from '@/lib/guard'

export async function POST(req: Request) {
  try {
    const s = await requireSession()
    const uid = (s as any).user.id as string
    const { messageIds } = (await req.json().catch(() => ({}))) as { messageIds?: string[] }
    if (!Array.isArray(messageIds) || messageIds.length === 0) {
      throw new ApiError(400, 'Invalid payload')
    }

    await prisma.messageSeen.createMany({
      data: messageIds.map((id) => ({ messageId: id, userId: uid })),
      skipDuplicates: true,
    })

    return json({ ok: true })
  } catch (e) {
    if (e instanceof ApiError) return json({ error: e.message }, { status: e.status })
    return json({ error: 'Internal error' }, { status: 500 })
  }
}