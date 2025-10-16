import { ApiError, requireSuperowner } from '@/lib/guard'
import { prisma } from '@/lib/db'

export async function GET(req: Request) {
  try {
    await requireSuperowner()
  } catch (error) {
    if (error instanceof ApiError) {
      return new Response(error.message, { status: error.status })
    }
    throw error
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