export const runtime = "nodejs";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export async function GET(_: Request, { params }:{ params:{ id: string } }) {
  const session = await getServerSession(authOptions as any).catch(()=>null);
  const viewerId = (session as any)?.user?.id as string | undefined;
  const targetId = params.id;
  if (!viewerId || !targetId) return NextResponse.json({ relation: "NONE", isBlocked: false, isMuted: false }, { headers:{ "cache-control":"no-store" } });

  // block / mute
  const blocked = await prisma.block.findFirst({ where: { blockerId: viewerId, targetId } }).catch(() => null);
  const muted = await prisma.mute.findFirst({ where: { ownerId: viewerId, peerId: targetId } }).catch(() => null);
  if (blocked) return NextResponse.json({ relation: "NONE", isBlocked: true, isMuted: !!muted }, { headers:{ "cache-control":"no-store" } });

  // determine relation using contact requests
  const out = await prisma.contact.findFirst({ where: { requesterId: viewerId, targetId } }).catch(() => null);
  const inc = await prisma.contact.findFirst({ where: { requesterId: targetId, targetId: viewerId } }).catch(() => null);

  let relation: "NONE" | "OUTGOING" | "INCOMING" | "CONFIRMED" = "NONE";
  if (out?.status === "CONFIRMED" || inc?.status === "CONFIRMED") relation = "CONFIRMED";
  else if (out?.status === "PENDING") relation = "OUTGOING";
  else if (inc?.status === "PENDING") relation = "INCOMING";

  return NextResponse.json({ relation, isBlocked: false, isMuted: !!muted }, { headers:{ "cache-control":"no-store" } });
}
