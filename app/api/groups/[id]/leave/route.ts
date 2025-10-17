import { prisma } from '@/lib/db'
import { json, requireSessionJson, ApiError } from '@/lib/guard'

export async function POST(_req: Request, { params }: { params: { id: string } }) {
  try {
    const { user } = await requireSessionJson()
    const uid = user.id
    // snaž se smazat přes unique… a fallback přes deleteMany
    await prisma.membership.delete({
      where: { userId_groupId: { userId: uid, groupId: params.id } }
    }).catch(async () => {
      await prisma.membership.deleteMany({ where: { userId: uid, groupId: params.id } })
    })
    return json({ ok: true })
  } catch (e) {
    if (e instanceof ApiError) return json({ error: e.message }, { status: e.status })
    return json({ error: 'Internal error' }, { status: 500 })
  }
}