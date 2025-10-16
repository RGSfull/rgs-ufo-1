import { getServerSession } from "next-auth";
import type { Session } from "next-auth";
import type { GroupRole } from "@prisma/client";
import type { GlobalRole } from "@/lib/rbac";
import { prisma } from "@/lib/db";
import { authOptions } from "@/lib/auth";

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) { super(message); this.status = status; }
}

export function json(data: any, init?: ResponseInit) {
  return new Response(JSON.stringify(data), {
    ...(init || {}),
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...(init?.headers || {}) }
  });
}

export async function requireSession(): Promise<Session> {
  const session = (await getServerSession(authOptions as any)) as any;
  if (!session?.user?.id) throw new ApiError(401, "Unauthorized");
  return session as Session;
}

export type SessionWithUserId = {
  user: { id: string; email?: string | null; name?: string | null; globalRole?: GlobalRole };
} & Session

// Drop-in helper pro route handlers: vrací session s garantovaným user.id
export async function requireSessionJson(): Promise<SessionWithUserId> {
  const session = (await getServerSession(authOptions as any)) as any
  if (!session?.user?.id) {
    // Konzistentní chování: vlastní ApiError; route handlery již zachytávají ApiError.
    throw new ApiError(401, 'Unauthorized')
  }
  return session as SessionWithUserId
}

const SUPER_EMAILS = (process.env.SUPEROWNERS || "").split(",").map(s => s.trim()).filter(Boolean);
export async function requireSuperowner() {
  const s = await requireSession();
  const email = s.user?.email || "";
  if (SUPER_EMAILS.length && !SUPER_EMAILS.includes(email)) throw new ApiError(403, "Forbidden");
  return s;
}

/**
 * Ověř, že aktuální uživatel má v dané skupině minimálně danou roli.
 * Příklad: requireGroupRole(groupId, 'MEMBER') → kdokoliv, kdo je členem.
 */
const RoleRank = {
  MEMBER: 1,
  MODERATOR: 2,
  ADMIN: 3,
  OWNER: 4,
} as const;

export async function requireGroupRole(groupId: string, minimum: GroupRole | keyof typeof RoleRank): Promise<SessionWithUserId> {
  const s = await requireSessionJson();
  const userId = s.user.id;

  const min = typeof minimum === "string" ? (RoleRank as any)[minimum] : (RoleRank as any)[minimum];
  if (!min) throw new ApiError(500, "Role rank resolution failed");

  const mem = await prisma.membership.findUnique({
    where: { userId_groupId: { userId, groupId } },
    select: { role: true },
  });
  if (!mem) throw new ApiError(403, "Forbidden");

  const have = (RoleRank as any)[mem.role];
  if (!have || have < min) throw new ApiError(403, "Forbidden");
  return s;
}