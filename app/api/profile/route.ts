export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireSessionJson } from "@/lib/guard";

export async function GET() {
  const { user } = await requireSessionJson();
  const me = await prisma.user.findUnique({
    where: { id: user.id },
    select: { id: true, email: true, displayName: true, avatarUrl: true, phoneE164: true, tag: true, profiles: { select: { id: true, label: true, isDefault: true } } },
  });
  return NextResponse.json({ me, user: me });
}

export async function PUT(req: Request) {
  const { user } = await requireSessionJson();
  const body = (await req.json().catch(() => ({}))) as { displayName?: string | null; avatarUrl?: string | null; phoneE164?: string | null; tag?: string | null };

  const data: any = {};
  if (typeof body.displayName === "string") data.displayName = body.displayName.trim() || null;
  if (typeof body.avatarUrl !== "undefined") data.avatarUrl = body.avatarUrl || null;
  if (typeof body.phoneE164 === "string") {
    const p = body.phoneE164.trim();
    if (p && !/^\+\d{6,15}$/.test(p)) return NextResponse.json({ error: "invalid_phone" }, { status: 400 });
    data.phoneE164 = p || null;
  }
  if (typeof body.tag !== "undefined") {
    const t = (body.tag ?? "").trim().toLowerCase();
    if (t) {
      if (!/^[a-z0-9._]{3,20}$/.test(t) || t.startsWith("rgs")) return NextResponse.json({ error: "invalid_tag" }, { status: 400 });
      data.tag = t;
    } else {
      data.tag = null;
    }
  }

  try {
    // Pokud není nic k aktualizaci, vrať aktuální profil (prevence chyby Prisma při prázdném `data`)
    if (Object.keys(data).length === 0) {
      const current = await prisma.user.findUnique({ where: { id: user.id }, select: { id: true, email: true, displayName: true, avatarUrl: true, phoneE164: true, tag: true } });
      return NextResponse.json({ ok: true, me: current, user: current });
    }

    const updated = await prisma.user.update({ where: { id: user.id }, data, select: { id: true, email: true, displayName: true, avatarUrl: true, phoneE164: true, tag: true } });
    return NextResponse.json({ ok: true, me: updated, user: updated });
  } catch (e: any) {
    // Log detailně pro debug v devu
    try { console.error("/api/profile PUT error:", e); } catch {}
    if (e?.code === "P2002") return NextResponse.json({ error: "conflict" }, { status: 409 });
    const body = { error: "internal" } as any;
    if (process.env.NODE_ENV !== 'production' && e?.message) body.detail = String(e.message);
    return NextResponse.json(body, { status: 500 });
  }
}
