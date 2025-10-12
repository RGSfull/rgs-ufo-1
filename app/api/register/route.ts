import { prisma } from '@/lib/db'
import { json } from '@/lib/guard'

export async function POST(req: Request) {
  try {
    const { email, password, displayName } = await req.json().catch(() => ({})) as {
      email?: string; password?: string; displayName?: string
    }

    if (!email || !password) {
      return json({ error: 'Chybí email nebo heslo' }, { status: 400 })
    }

    const existing = await prisma.user.findUnique({ where: { email } })
    if (existing) {
      return json({ error: 'Uživatel s tímto emailem už existuje' }, { status: 409 })
    }

    // hash hesla (node-rs/argon2)
    const { hash } = await import('@node-rs/argon2')
    const passwordHash = await hash(password)

    const user = await prisma.user.create({
      data: {
        email,
        passwordHash,
        displayName: displayName?.trim() || null,
        globalRole: 'USER',
      },
      select: { id: true, email: true, displayName: true }
    })

    return json({ ok: true, user }, { status: 201 })
  } catch (e: any) {
    return json({ error: 'Internal error' }, { status: 500 })
  }
}