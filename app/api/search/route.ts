import { prisma } from '@/lib/db'
import { json, requireSessionJson, ApiError } from '@/lib/guard'

export async function GET(req: Request) {
  try {
  await requireSessionJson()
    const { searchParams } = new URL(req.url)
    const q = (searchParams.get('q') || '').trim()
    if (!q) return json({ users: [], groups: [], products: [] })

    const [users, groups, products] = await Promise.all([
      prisma.user.findMany({
        where: { OR: [{ email: { contains: q, mode: 'insensitive' } }, { displayName: { contains: q, mode: 'insensitive' } }] },
        select: { id: true, email: true, displayName: true }, take: 5
      }),
      prisma.group.findMany({
        where: { name: { contains: q, mode: 'insensitive' } },
        select: { id: true, name: true, isChannel: true }, take: 5
      }),
      prisma.product.findMany({
        where: { title: { contains: q, mode: 'insensitive' } },
        select: { id: true, title: true, priceCents: true }, take: 5
      })
    ])
    return json({ users, groups, products })
  } catch (e) {
    if (e instanceof ApiError) return json({ error: e.message }, { status: e.status })
    return json({ error: 'Internal error' }, { status: 500 })
  }
}