import { prisma } from '@/lib/db'
import { json, requireSession, ApiError } from '@/lib/guard'
import { getRelation } from '@/lib/contacts'

export async function GET(_req: Request, { params }: { params: { id: string } }) {
  try {
    const s = await requireSession()
    const myId = (s as any).user.id as string
    const uid = params.id
    if (!uid) throw new ApiError(400, 'Missing id')

    const u = await prisma.user.findUnique({
      where: { id: uid },
      select: { id:true, email:true, displayName:true, username:true, bio:true, avatarUrl:true, createdAt:true }
    })
    if (!u) throw new ApiError(404, 'User not found')

    const relation = await getRelation(myId, uid)
    return json({ user: u, relation })
  } catch (e:any) {
    if (e instanceof ApiError) return json({ error: e.message }, { status: e.status })
    return json({ error: 'Internal error' }, { status: 500 })
  }
}
