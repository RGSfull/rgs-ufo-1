export const runtime = "nodejs";
export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireSessionJson } from "@/lib/guard";

export async function POST(req: Request) {
  const { user } = await requireSessionJson();
  const { label } = await req.json().catch(() => ({}));
  const created = await (prisma as any).userProfile.create({
    data: { userId: user.id, label: (label || "Nový profil").toString().slice(0, 32) },
  });
  return NextResponse.json({ ok: true, profile: created });
}

export async function PUT(req: Request) {
  const { user } = await requireSessionJson();
  const { id, setDefault } = await req.json().catch(() => ({}));
  if (!id) return NextResponse.json({ error: "missing_id" }, { status: 400 });
  if (setDefault) {
    await (prisma as any).userProfile.updateMany({ where: { userId: user.id }, data: { isDefault: false } });
    await (prisma as any).userProfile.update({ where: { id }, data: { isDefault: true } });
  }
  const list = await (prisma as any).userProfile.findMany({ where: { userId: user.id }, select: { id: true, label: true, isDefault: true } });
  return NextResponse.json({ ok: true, profiles: list });
}
