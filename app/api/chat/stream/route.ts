// app/api/chat/stream/route.ts
import { json, ApiError, requireSession } from '@/lib/guard'
import { prisma } from '@/lib/db'

const channels =
  (global as any).__sseChannels ||
  new Map<string, Set<WritableStreamDefaultWriter<string>>>()
;(global as any).__sseChannels = channels

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url)
    const groupId = searchParams.get('groupId') || ''
    if (!groupId) throw new ApiError(400, 'Missing groupId')

    const s = await requireSession()
    const uid = (s as any).user.id as string

    // tichý auto-join: pokud ještě nejsem člen, přidej mě jako MEMBER
    const mem = await prisma.membership.findUnique({
      where: { userId_groupId: { userId: uid, groupId } },
    })
    if (!mem) {
      await prisma.membership.create({
        data: { userId: uid, groupId, role: 'MEMBER' },
      })
    }

    // zaregistruj listener do kanálu
    const stream = new TransformStream<string, Uint8Array>({
      transform(chunk, controller) {
        controller.enqueue(new TextEncoder().encode(chunk))
      },
    })
    const writer = stream.writable.getWriter()
    if (!channels.has(groupId)) channels.set(groupId, new Set())
    channels.get(groupId)!.add(writer)

    // heartbeat, aby proxy neukončila spojení
    const interval = setInterval(() => {
      writer.write(`: ping\n\n`)
    }, 15000)

    const cleanup = () => {
      clearInterval(interval)
      channels.get(groupId)?.delete(writer)
      try { writer.close() } catch {}
    }
    ;(req as any).signal?.addEventListener?.('abort', cleanup)

    // úvodní event
    await writer.write(`event: ready\ndata: {"groupId":"${groupId}"}\n\n`)

    return new Response(stream.readable, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache, no-transform',
        'Connection': 'keep-alive',
      },
    })
  } catch (e) {
    if (e instanceof ApiError) return json({ error: e.message }, { status: e.status })
    return json({ error: 'Internal error' }, { status: 500 })
  }
}