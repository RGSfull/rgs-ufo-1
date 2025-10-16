import { prisma } from '@/lib/db'
import { json, requireSessionJson, ApiError } from '@/lib/guard'

export async function POST(req: Request) {
  try {
    // 1) nejdřív tělo requestu
    const rawBody = await req.json().catch(() => null)
    const { userId, email } = (rawBody && typeof rawBody === 'object' ? rawBody : {}) as {
      userId?: string
      email?: string
    }
    const rawId = userId?.trim()
    const rawEmail = email?.trim()

    if (!rawId && !rawEmail) throw new ApiError(400, 'Missing userId or email')

    // 2) session (musí být přihlášen)
  const { user } = await requireSessionJson()
  const me = user.id
    if (!me) throw new ApiError(401, 'Unauthorized')

    // 3) spočítej youId (dle id nebo e-mailu)
    let youId = rawId
    if (!youId && rawEmail) {
      const found = await prisma.user.findUnique({ where: { email: rawEmail }, select: { id: true } })
      if (!found) throw new ApiError(404, 'User not found by email')
      youId = found.id
    }
    if (!youId || youId === me) throw new ApiError(400, 'Invalid userId')

    // 4) už DM existuje?
    const existing = await prisma.group.findFirst({
      where: {
        isChannel: false,
        memberships: { some: { userId: me } },
        AND: { memberships: { some: { userId: youId } } },
      },
      select: { id: true },
    })
    if (existing) return json({ ok: true, groupId: existing.id })

    // 5) jména až teď (když máme platné ID)
    const [meUser, youUser] = await Promise.all([
      prisma.user.findUnique({ where: { id: me },    select: { displayName: true, email: true } }),
      prisma.user.findUnique({ where: { id: youId }, select: { displayName: true, email: true } }),
    ])
    if (!meUser || !youUser) throw new ApiError(404, 'User not found')

    const meName  = meUser.displayName  || meUser.email.split('@')[0]
    const youName = youUser.displayName || youUser.email.split('@')[0]

    const g = await prisma.group.create({
      data: { name: `${meName} ↔ ${youName}`, isChannel: false },
      select: { id: true },
    })

    await prisma.membership.createMany({
      data: [
        { userId: me,    groupId: g.id, role: 'MEMBER' },
        { userId: youId, groupId: g.id, role: 'MEMBER' },
      ],
      skipDuplicates: true,
    })

    return json({ ok: true, groupId: g.id }, { status: 201 })
  } catch (e) {
    console.error('DM error:', e)
    if (e instanceof ApiError) return json({ error: e.message }, { status: e.status })
    return json({ error: 'Internal error' }, { status: 500 })
  }
}

export async function GET() {
  return json({ error: 'Method Not Allowed' }, { status: 405 })
}