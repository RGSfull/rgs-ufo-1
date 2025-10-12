import { auth } from '@/lib/auth'
import { prisma } from '@/lib/db'

export async function GET(req: Request) {
  const s = await auth()
  if (!s?.user || (s as any).user.globalRole !== 'SUPEROWNER') {
    return new Response('Forbidden', { status: 403 })
  }
  const { searchParams } = new URL(req.url)
  const groupId = searchParams.get('groupId') || ''
  if (!groupId) return new Response('Bad Request', { status: 400 })

  const data = await prisma.message.findMany({
    where: { groupId },
    select: { id:true, type:true, content:true, authorId:true, createdAt:true, expiresAt:true }
  })
  const body = JSON.stringify({ groupId, messages: data }, null, 2)
  return new Response(body, {
    headers: {
      'Content-Type': 'application/json',
      'Content-Disposition': `attachment; filename="chat-${groupId}.json"`
    }
  })
}