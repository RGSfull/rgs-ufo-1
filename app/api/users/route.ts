import { prisma } from '@/lib/db'
import { json, requireSessionJson, ApiError } from '@/lib/guard'

export async function GET() {
  try {
  await requireSessionJson()
    const users = await prisma.user.findMany({
      select: {
        id: true,
        email: true,
        displayName: true,
        avatarUrl: true,
        tag: true,
        createdAt: true
      },
      orderBy: { createdAt: 'asc' },
      take: 100
    })
    return json({ users })
  } catch (e) {
    if (e instanceof ApiError)
      return json({ error: e.message }, { status: e.status })
    return json({ error: 'Internal error' }, { status: 500 })
  }
}