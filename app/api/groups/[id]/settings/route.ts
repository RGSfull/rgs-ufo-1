import { prisma } from "@/lib/db";
import { requireSessionJson, ApiError } from "@/lib/guard";

function normalizeTtl(value: unknown) {
  const n = Number(value ?? 0);
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.floor(n);
}

export async function GET(_req: Request, { params }: { params: { id: string } }) {
  const { user } = await requireSessionJson();
  const groupId = params.id;
  if (!groupId) {
    throw new ApiError(400, "Invalid group id");
  }

  const membership = await prisma.membership.findUnique({
    where: { userId_groupId: { userId: user.id, groupId } },
    select: { userId: true },
  });

  if (!membership) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  const group = await prisma.group.findUnique({
    where: { id: groupId },
    select: { messageTtlSeconds: true } as any,
  } as any);

  const ttl = Number(((group as any)?.messageTtlSeconds ?? (group as any)?.ttlSeconds) ?? 0) || 0;
  return Response.json({ ttlSeconds: ttl, messageTtlSeconds: ttl });
}

export async function PUT(req: Request, { params }: { params: { id: string } }) {
  const { user } = await requireSessionJson();
  const groupId = params.id;
  if (!groupId) {
    throw new ApiError(400, "Invalid group id");
  }

  const membership = await prisma.membership.findUnique({
    where: { userId_groupId: { userId: user.id, groupId } },
    select: { userId: true },
  });

  if (!membership) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json().catch(() => ({} as any));
  const ttl = normalizeTtl(body?.ttlSeconds ?? body?.messageTtlSeconds);

  await prisma.group.update({
    where: { id: groupId },
    data: { messageTtlSeconds: ttl } as any,
  } as any);

  return Response.json({ ttlSeconds: ttl, messageTtlSeconds: ttl });
}
