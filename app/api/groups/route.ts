import { prisma } from '@/lib/db'
import { json, requireSession, ApiError } from '@/lib/guard'

export async function GET() {
  try {
    const s = await requireSession()
    const uid = (s as any).user.id as string

    // načti všechny skupiny, kde je uživatel členem
    const groups = await prisma.group.findMany({
      where: { memberships: { some: { userId: uid } } },
      select: {
        id: true,
        name: true,
        isChannel: true,
        createdAt: true,
        memberships: {
          select: {
            userId: true,
            user: { select: { displayName: true, email: true } }
          }
        },
        messages: {
          orderBy: { createdAt: 'desc' },
          take: 1,
          select: { content: true, createdAt: true }
        }
      },
      orderBy: { createdAt: 'desc' }
    })

    // převod na tvar, který čeká chat seznam
    const mapped = groups.map((g: any) => ({
      id: g.id,
      name: g.name,
      isChannel: g.isChannel,
      createdAt: g.createdAt,
      nameForMe: g.isChannel
        ? g.name
        : (g.memberships.find((m: any) => m.userId !== uid)?.user.displayName ||
           g.memberships.find((m: any) => m.userId !== uid)?.user.email.split('@')[0] ||
           'Soukromý chat'),
      preview: g.messages[0]?.content ?? null,
      previewAt: g.messages[0]?.createdAt ?? null,
      unreadCount: 0 // zatím fixně, lze doplnit podle MessageSeen
    }))

    return json({ groups: mapped })
  } catch (e) {
    if (e instanceof ApiError)
      return json({ error: e.message }, { status: e.status })
    return json({ error: 'Internal error' }, { status: 500 })
  }
}