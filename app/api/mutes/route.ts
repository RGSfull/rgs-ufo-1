import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const session = await getServerSession(authOptions as any);
  const uid = (session as any)?.user?.id;
  if (!uid) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  const { peerId, mute } = await req.json().catch(() => ({} as any));
  if (!peerId) return NextResponse.json({ message: "peerId missing" }, { status: 400 });

  try {
    if (mute) {
      const existing = await prisma.mute.findFirst({ where: { ownerId: uid, peerId } }).catch(() => null);
      if (!existing) {
        await prisma.mute.create({ data: { ownerId: uid, peerId } }).catch(() => null);
      }
    } else {
      await prisma.mute.deleteMany({ where: { ownerId: uid, peerId } });
    }
    return NextResponse.json({ ok: true });
  } catch (e: any) {
    console.error('mutes POST error', e?.message ?? e);
    return NextResponse.json({ message: 'error' }, { status: 500 });
  }
}
