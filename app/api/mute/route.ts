export const runtime = "nodejs";
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";

// POST → přidat mute
export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions as any);
    const viewerId = (session as any)?.user?.id as string | undefined;
    if (!viewerId) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const peerId = body.userId as string;
    if (!peerId) return NextResponse.json({ error: "missing peerId" }, { status: 400 });

    // vytvořit pouze pokud neexistuje (upsert s compound-where může být nepodporovaný ve generated types)
    const existing = await prisma.mute.findFirst({ where: { ownerId: viewerId, peerId } }).catch(() => null);
    if (!existing) {
      const mute = await prisma.mute.create({ data: { ownerId: viewerId, peerId } }).catch(() => null);
      return NextResponse.json({ ok: true, mute });
    }
    return NextResponse.json({ ok: true, mute: existing });
  } catch (e) {
    console.error("Mute error", e);
    return NextResponse.json({ error: "failed" }, { status: 500 });
  }
}

// DELETE → zrušit mute
export async function DELETE(req: Request) {
  try {
    const session = await getServerSession(authOptions as any);
    const viewerId = (session as any)?.user?.id as string | undefined;
    if (!viewerId) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const peerId = body.userId as string;
    if (!peerId) return NextResponse.json({ error: "missing peerId" }, { status: 400 });

    await prisma.mute.deleteMany({ where: { ownerId: viewerId, peerId } }).catch(() => null);

    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("Unmute error", e);
    return NextResponse.json({ error: "failed" }, { status: 500 });
  }
}
