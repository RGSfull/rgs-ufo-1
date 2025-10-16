// app/api/messages/seen/route.ts
import { prisma } from '@/lib/db'
import { json, requireSessionJson, ApiError } from '@/lib/guard'

export async function POST(req: Request) {
  try {
    const { user } = await requireSessionJson()
    const uid = user.id

    const rawBody = await req.json().catch(() => null)
    const { messageIds } = (rawBody && typeof rawBody === 'object' ? rawBody : {}) as { messageIds?: unknown }
    if (!Array.isArray(messageIds) || messageIds.some((id) => typeof id !== 'string')) {
      throw new ApiError(400, 'Missing messageIds')
    }
    const ids = messageIds as string[]
    if (ids.length === 0) throw new ApiError(400, 'Missing messageIds')

    // Vložíme záznamy "seen" – použijte upsert-like: delete duplikátů řeší unique constraint
    // Pokud nemáš MessageSeen model, můžeš vynechat a jen nastavit lastReadAt v membership (ale to je méně přesné)
    await prisma.$transaction(
      ids.map((id) =>
        prisma.messageSeen.upsert({
          where: { messageId_userId: { messageId: id, userId: uid } },
          create: { messageId: id, userId: uid },
          update: { seenAt: new Date() },
        })
      )
    )

    return json({ ok: true })
  } catch (e) {
    if (e instanceof ApiError) return json({ error: e.message }, { status: e.status })
    return json({ error: 'Internal error' }, { status: 500 })
  }
}