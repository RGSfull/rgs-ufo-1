import { json, ApiError, requireSessionJson } from '@/lib/guard'
import { prisma } from '@/lib/db'

type ChannelWriter = WritableStreamDefaultWriter<string>
type ChannelRegistry = Map<string, Set<ChannelWriter>>

declare global {
  // eslint-disable-next-line no-var
  var __sseChannels: ChannelRegistry | undefined
}

const channels: ChannelRegistry = globalThis.__sseChannels ?? new Map()
globalThis.__sseChannels = channels

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url)
    const groupId = searchParams.get('groupId') || ''
    if (!groupId) throw new ApiError(400, 'Missing groupId')

  const { user } = await requireSessionJson()
  const userId = user.id

    // auto-join jako MEMBER, pokud ještě nejsem
    const mem = await prisma.membership.findUnique({ where: { userId_groupId: { userId, groupId } } })
    if (!mem) await prisma.membership.create({ data: { userId, groupId, role: 'MEMBER' } })

    // zaregistruj listener
    const stream = new TransformStream<string, Uint8Array>({
      transform(chunk, controller) { controller.enqueue(new TextEncoder().encode(chunk)) }
    })
    const writer = stream.writable.getWriter()
    if (!channels.has(groupId)) channels.set(groupId, new Set())
    channels.get(groupId)!.add(writer)

    const interval = setInterval(() => { writer.write(`: ping\n\n`) }, 15000)

    const cleanup = () => {
      clearInterval(interval)
      channels.get(groupId)?.delete(writer)
      void writer.close().catch(() => {})
    }
    req.signal.addEventListener('abort', cleanup, { once: true })

    await writer.write(`event: ready\ndata: {"groupId":"${groupId}"}\n\n`)
    return new Response(stream.readable, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache, no-transform',
        'Connection': 'keep-alive',
      }
    })
  } catch (e) {
    if (e instanceof ApiError) return json({ error: e.message }, { status: e.status })
    return json({ error: 'Internal error' }, { status: 500 })
  }
}