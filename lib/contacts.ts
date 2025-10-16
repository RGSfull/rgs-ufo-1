import { prisma } from '@/lib/db'

export type Relation = {
  iSent: 'PENDING'|'CONFIRMED'|'BLOCKED'|null
  heSent: 'PENDING'|'CONFIRMED'|'BLOCKED'|null
  isMutual: boolean
  contactCount: number
}

export async function getRelation(myId: string, otherId: string): Promise<Relation> {
  const [meToHim, himToMe, acceptedCount] = await Promise.all([
    prisma.contact.findFirst({ where: { requesterId: myId, targetId: otherId }, select: { status: true } }).catch(() => null),
    prisma.contact.findFirst({ where: { requesterId: otherId, targetId: myId }, select: { status: true } }).catch(() => null),
    prisma.contact.count({ where: { OR: [{ requesterId: otherId, status: 'CONFIRMED' }, { targetId: otherId, status: 'CONFIRMED' }] } }).catch(() => 0),
  ])
  const iSent  = meToHim?.status ?? null
  const heSent = himToMe?.status ?? null
  const isMutual = (iSent === 'CONFIRMED' && heSent === 'CONFIRMED')
  return { iSent, heSent, isMutual, contactCount: acceptedCount }
}
