import { prisma } from "./db";

export async function getRelationFlags(viewerId: string | undefined, userId: string) {
  // defaults
  const result = { isContact: false, isMutedByMe: false, isBlockedByMe: false };
  if (!viewerId) return result;

  try {
    const [contact, mute, block] = await Promise.all([
  prisma.contact.findFirst({ where: { requesterId: viewerId, targetId: userId } }).catch(() => null),
      prisma.mute.findFirst({ where: { ownerId: viewerId, peerId: userId } }).catch(() => null),
      prisma.block.findFirst({ where: { blockerId: viewerId, targetId: userId } }).catch(() => null),
    ]);
    return { isContact: !!contact, isMutedByMe: !!mute, isBlockedByMe: !!block };
  } catch (e) {
    return result;
  }
}
