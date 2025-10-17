import { prisma } from "@/lib/db";
import { requireSessionJson, ApiError } from "@/lib/guard";
import { ensureDmGroup, findDmGroupId } from "@/lib/dm";

function normalizeTtl(value: unknown) {
  const n = Number(value ?? 0);
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.floor(n);
}

export async function GET(_req: Request, { params }: { params: { peerId: string } }) {
  const { user } = await requireSessionJson();
  const meId = user.id;
  const peerId = params.peerId;
  if (!peerId || peerId === meId) {
  return Response.json({ ttlSeconds: 0, messageTtlSeconds: 0 });
  }

  const groupId = await findDmGroupId(meId, peerId);
  if (!groupId) {
    return Response.json({ ttlSeconds: 0, messageTtlSeconds: 0 });
  }

  // DB má sloupec messageTtlSeconds; typy klienta mohou být ještě na ttlSeconds
  const row = await prisma.group.findUnique({
    where: { id: groupId },
    select: { messageTtlSeconds: true } as any,
  } as any);

  const ttl = Number(((row as any)?.messageTtlSeconds ?? (row as any)?.ttlSeconds) ?? 0) || 0;
  return Response.json({ ttlSeconds: ttl, messageTtlSeconds: ttl });
}

export async function PUT(req: Request, { params }: { params: { peerId: string } }) {
  const { user } = await requireSessionJson();
  const meId = user.id;
  const peerId = params.peerId;
  if (!peerId || peerId === meId) {
    throw new ApiError(400, "Invalid peerId");
  }

  const body = await req.json().catch(() => ({} as any));
  const ttl = normalizeTtl(body?.ttlSeconds ?? body?.messageTtlSeconds);

  const groupId = await ensureDmGroup(meId, peerId);

  await prisma.group.update({
    where: { id: groupId },
    data: { messageTtlSeconds: ttl } as any,
  } as any);

  return Response.json({ ttlSeconds: ttl, messageTtlSeconds: ttl });
}
