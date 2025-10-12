// app/api/presence/route.ts
import { json, requireSession, ApiError } from '@/lib/guard'
import { heartbeat, getPresence } from '@/lib/presence'

export async function POST(req: Request) {
  try {
    const s = await requireSession()
    const uid = (s as any).user.id as string
    const { groupId, typing } = await req.json().catch(() => ({})) as { groupId?: string; typing?: boolean }
    if (!groupId) throw new ApiError(400, 'Missing groupId')
    heartbeat(groupId, uid, !!typing)
    return json({ ok: true })
  } catch (e) {
    if (e instanceof ApiError) return json({ error: e.message }, { status: e.status })
    return json({ error: 'Internal error' }, { status: 500 })
  }
}

export async function GET(req: Request) {
  try {
    await requireSession()
    const { searchParams } = new URL(req.url)
    const groupId = searchParams.get('groupId') || ''
    if (!groupId) throw new ApiError(400, 'Missing groupId')
    const p = getPresence(groupId)
    return json(p)
  } catch (e) {
    if (e instanceof ApiError) return json({ error: e.message }, { status: e.status })
    return json({ error: 'Internal error' }, { status: 500 })
  }
}