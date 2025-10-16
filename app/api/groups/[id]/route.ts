import { prisma } from '@/lib/db'
import { json, requireSessionJson, ApiError } from '@/lib/guard'
import { isSuperowner } from '@/lib/rbac'

type Params = { params: { id: string } }

export async function GET(_req: Request, { params }: Params) {
  try {
    const { user } = await requireSessionJson()
    const uid = user.id

    const g = await prisma.group.findUnique({
      where: { id: params.id },
      select: {
        id: true,
        name: true,
        isChannel: true,
        createdAt: true,
        memberships: {
          select: {
            userId: true,
            user: { select: { displayName: true, email: true } },
          },
        },
      },
    })
    if (!g) throw new ApiError(404, 'Not found')

    let nameForMe = g.name
    if (!g.isChannel && g.memberships.length >= 2) {
      const other = g.memberships.find((m) => m.userId !== uid)?.user
      const otherName =
        other?.displayName || other?.email?.split('@')[0] || 'Soukromý chat'
      nameForMe = otherName
    }
    return json({
      group: {
        id: g.id,
        isChannel: g.isChannel,
        name: g.name,
        nameForMe,
        createdAt: g.createdAt,
      },
    })
  } catch (e) {
    if (e instanceof ApiError) return json({ error: e.message }, { status: e.status })
    return json({ error: 'Internal error' }, { status: 500 })
  }
}

export async function DELETE(_req: Request, { params }: Params) {
  try {
    const { user } = await requireSessionJson()
    const uid = user.id
    const supero = isSuperowner(user.globalRole)

    if (!supero) {
      const mem = await prisma.membership.findUnique({
        where: { userId_groupId: { userId: uid, groupId: params.id } },
        select: { role: true },
      })
      if (!mem || mem.role !== 'OWNER') throw new ApiError(403, 'Forbidden')
    }

    await prisma.group.delete({ where: { id: params.id } })
    return json({}, { status: 204 })
  } catch (e) {
    if (e instanceof ApiError) return json({ error: e.message }, { status: e.status })
    return json({ error: 'Internal error' }, { status: 500 })
  }
}