import { prisma } from '@/lib/db'
import { json, requireSession, ApiError } from '@/lib/guard'

function normalizeUsername(u?: string | null): string | null {
  if (!u) return null
  const v = u.trim().toLowerCase()
  if (!v) return null
  if (!/^[a-z0-9._-]{3,24}$/.test(v))
    throw new ApiError(400, 'Neplatné uživatelské jméno (a–z, 0–9, . _ -, 3–24 znaků)')
  const reserved = new Set(['admin', 'root', 'system', 'support', 'inner', 'circle'])
  if (reserved.has(v)) throw new ApiError(400, 'Toto jméno je rezervované')
  return v
}

export async function GET() {
  try {
    const s = await requireSession()
    const uid = (s as any).user.id as string
    const user = await prisma.user.findUnique({
      where: { id: uid },
      select: { email: true, displayName: true, username: true, bio: true, avatarUrl: true },
    })
    return json({ user })
  } catch (e) {
    if (e instanceof ApiError) return json({ error: e.message }, { status: e.status })
    return json({ error: 'Internal error' }, { status: 500 })
  }
}

export async function POST(req: Request) {
  try {
    const s = await requireSession()
    const uid = (s as any).user.id as string
    const body = (await req.json().catch(() => ({}))) as {
      displayName?: string
      username?: string
      bio?: string
      avatarUrl?: string
    }

    const displayName = body.displayName?.trim() || null
    const bio = body.bio?.trim() || null
    const avatarUrl = body.avatarUrl?.trim() || null
    const username = normalizeUsername(body.username ?? null)

    const user = await prisma.user.update({
      where: { id: uid },
      data: { displayName, bio, avatarUrl, username },
      select: { email: true, displayName: true, username: true, bio: true, avatarUrl: true },
    })
    return json({ ok: true, user })
  } catch (e: any) {
    if (e.code === 'P2002')
      return json({ error: 'Uživatelské jméno je už obsazené' }, { status: 409 })
    if (e instanceof ApiError)
      return json({ error: e.message }, { status: e.status })
    return json({ error: 'Internal error' }, { status: 500 })
  }
}