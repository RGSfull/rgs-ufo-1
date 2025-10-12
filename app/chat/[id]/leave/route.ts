import { prisma } from '@/lib/db'
import { json, requireSession, ApiError } from '@/lib/guard'

export async function POST(_req: Request, { params }: { params: { id: string } }) {
  try {
    const s = await requireSession()
    const uid = (s as any).user.id as string
    await prisma.membership.delete({ where: { userId_groupId: { userId: uid, groupId: params.id } } }).catch(() => {})
    return json({ ok: true })
  } catch (e) {
    if (e instanceof ApiError) return json({ error: e.message }, { status: e.status })
    return json({ error: 'Internal error' }, { status: 500 })
  }
}