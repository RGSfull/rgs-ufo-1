import { prisma } from '@/lib/db'
import { json, requireSessionJson, ApiError } from '@/lib/guard'

const PRESETS = [
  5,10,30, 60,300,600,900,1800, 3600,7200,18000,43200, 86400,604800,2592000
] as const

const LABEL: Record<number,string> = {
  5:'5 s',10:'10 s',30:'30 s',
  60:'1 min',300:'5 min',600:'10 min',900:'15 min',1800:'30 min',
  3600:'1 h',7200:'2 h',18000:'5 h',43200:'12 h',
  86400:'1 den',604800:'1 týden',2592000:'1 měsíc',
}

export async function POST(req: Request, { params }: { params: { id: string } }) {
  try {
    const { user } = await requireSessionJson()
    const uid = user.id

    const rawBody = await req.json().catch(() => null)
    const seconds = Number((rawBody && typeof rawBody === 'object' ? (rawBody as { seconds?: number }).seconds : 0) ?? 0)
    const isPreset = PRESETS.some((preset) => preset === seconds)
    if (seconds !== 0 && !isPreset) {
      throw new ApiError(400, 'Invalid preset')
    }

    // ⬇️ kdokoliv, kdo je členem group, může nastavit TTL
    const mem = await prisma.membership.findUnique({
      where: { userId_groupId: { userId: uid, groupId: params.id } },
      select: { userId: true }
    })
    if (!mem) throw new ApiError(403, 'Forbidden')

    const ttlSeconds = seconds || 0
    await prisma.group.update({
      where: { id: params.id },
      data: { messageTtlSeconds: ttlSeconds } as any,
    } as any)

    const me = await prisma.user.findUnique({ where: { id: uid }, select: { displayName:true, email:true } })
    const meName = me?.displayName || me?.email?.split('@')[0] || 'Uživatel'

    await prisma.message.create({
      data: {
        groupId: params.id,
        authorId: uid,
        type: 'SYSTEM',
        content: ttlSeconds
          ? `${meName} nastavil(a) samodestrukční odpočet na ${LABEL[ttlSeconds] ?? (ttlSeconds+'s')}.`
          : `${meName} zrušil(a) samodestrukční odpočet.`,
      }
    })

    return json({ ok: true })
  } catch (e) {
    if (e instanceof ApiError) return json({ error: e.message }, { status: e.status })
    return json({ error: 'Internal error' }, { status: 500 })
  }
}