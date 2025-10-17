import { prisma } from "@/lib/db";

export async function safeUpsertContact(ownerId: string, targetId: string) {
  try {
    // if contact doesn't exist, create it
    const existing = await prisma.contact.findFirst({ where: { requesterId: ownerId, targetId } }).catch(() => null);
    if (!existing) {
      await prisma.contact.create({ data: { requesterId: ownerId, targetId, status: 'PENDING' } }).catch(() => null);
    }
    return { ok: true };
  } catch (e) {
    console.warn("safeUpsertContact error:", e);
    return { ok: false, error: "not_implemented" };
  }
}

export async function safeToggleBlock(blockerId: string, blockedId: string) {
  try {
    // @ts-ignore
    const existing = await prisma.block.findFirst({ where: { blockerId, targetId: blockedId } }).catch(() => null);
    if (existing) {
      await prisma.block.delete({ where: { id: existing.id } }).catch(() => null);
      return { ok: true, blocked: false };
    } else {
      await prisma.block.create({ data: { blockerId, targetId: blockedId } }).catch(() => null);
      return { ok: true, blocked: true };
    }
  } catch (e) {
    console.warn("safeToggleBlock error:", e);
    return { ok: false, error: "not_implemented" };
  }
}
