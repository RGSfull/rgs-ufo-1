import { prisma } from "@/lib/db";
import { ApiError } from "@/lib/guard";

export async function findDmGroupId(a: string, b: string) {
  const row = await prisma.group.findFirst({
    where: {
      isChannel: false,
      memberships: { some: { userId: a } },
      AND: { memberships: { some: { userId: b } } },
    },
    select: { id: true },
  });
  return row?.id ?? null;
}

export async function ensureDmGroup(a: string, b: string) {
  const existing = await findDmGroupId(a, b);
  if (existing) return existing;

  const [meUser, peerUser] = await Promise.all([
    prisma.user.findUnique({ where: { id: a }, select: { displayName: true, email: true } }),
    prisma.user.findUnique({ where: { id: b }, select: { displayName: true, email: true } }),
  ]);

  if (!meUser || !peerUser) {
    throw new ApiError(404, "User not found");
  }

  const meName = meUser.displayName || meUser.email.split("@")[0];
  const peerName = peerUser.displayName || peerUser.email.split("@")[0];

  const group = await prisma.group.create({
    data: {
      name: `${meName} ↔ ${peerName}`,
      isChannel: false,
    },
    select: { id: true },
  });

  await prisma.membership.createMany({
    data: [
      { userId: a, groupId: group.id, role: "MEMBER" },
      { userId: b, groupId: group.id, role: "MEMBER" },
    ],
    skipDuplicates: true,
  });

  return group.id;
}

// === New DM threads ===
export function dmKey(a: string, b: string) {
  return [a, b].sort().join("_");
}

export async function ensureDmThread(aUserId: string, bUserId: string) {
  const key = dmKey(aUserId, bUserId);
  return (prisma as any).dmThread.upsert({ where: { key }, update: {}, create: { key, aUserId, bUserId } });
}

export async function getDmThread(aUserId: string, bUserId: string) {
  const key = dmKey(aUserId, bUserId);
  return (prisma as any).dmThread.findUnique({ where: { key } });
}
