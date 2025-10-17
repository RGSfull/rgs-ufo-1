import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const session = await getServerSession(authOptions as any);
  const uid = (session as any)?.user?.id;
  if (!uid) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  const { peerId, block } = await req.json().catch(() => ({} as any));
  if (!peerId) return NextResponse.json({ message: "peerId missing" }, { status: 400 });

  try {
    if (block) {
      const existing = await prisma.block.findFirst({ where: { blockerId: uid, targetId: peerId } }).catch(() => null);
      if (!existing) {
        await prisma.block.create({ data: { blockerId: uid, targetId: peerId } }).catch(() => null);
      }
      return NextResponse.json({ ok: true });
    } else {
      await prisma.block.deleteMany({ where: { blockerId: uid, targetId: peerId } });
      return NextResponse.json({ ok: true });
    }
  } catch (e: any) {
    console.error('blocks POST error', e?.message ?? e);
    return NextResponse.json({ message: 'error' }, { status: 500 });
  }
}
