import { json, requireSessionJson, ApiError } from '@/lib/guard'
import { getPresence, heartbeat } from '@/lib/presence'

export async function POST(req: Request) {
  try {
    const { user } = await requireSessionJson()
    const uid = user.id

    const rawBody = await req.json().catch(() => null)
    const { groupId, typing } = (rawBody && typeof rawBody === 'object' ? rawBody : {}) as {
      groupId?: string
      typing?: boolean
    }
    if (!groupId) throw new ApiError(400, 'Missing groupId')
    heartbeat(groupId, uid, Boolean(typing))
    return json({ ok: true })
  } catch (error) {
    if (error instanceof ApiError) return json({ error: error.message }, { status: error.status })
    return json({ error: 'Internal error' }, { status: 500 })
  }
}

export async function GET(req: Request) {
  try {
    await requireSessionJson()
    const { searchParams } = new URL(req.url)
    const groupId = searchParams.get('groupId') || ''
    if (!groupId) throw new ApiError(400, 'Missing groupId')
    const { online, typing } = getPresence(groupId)
    return json({ online, typing })
  } catch (error) {
    if (error instanceof ApiError) return json({ error: error.message }, { status: error.status })
    return json({ error: 'Internal error' }, { status: 500 })
  }
}