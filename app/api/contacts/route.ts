import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const session = await getServerSession(authOptions as any);
  const uid = (session as any)?.user?.id;
  if (!uid) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  const { peerId } = await req.json().catch(() => ({} as any));
  if (!peerId) return NextResponse.json({ message: "peerId missing" }, { status: 400 });

  try {
    // Create if not exists (avoid compound unique where typing issues)
    const existing = await prisma.contact.findFirst({ where: { requesterId: uid, targetId: peerId } }).catch(() => null);
    if (!existing) {
      await prisma.contact.create({ data: { requesterId: uid, targetId: peerId, status: 'PENDING' } }).catch(() => null);
    }
    return NextResponse.json({ ok: true });
  } catch (e: any) {
    console.error('contacts POST error', e?.message ?? e);
    return NextResponse.json({ message: 'error' }, { status: 500 });
  }
}
