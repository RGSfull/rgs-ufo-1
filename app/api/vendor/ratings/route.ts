export const runtime = "nodejs";
export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireSessionJson } from "@/lib/guard";

// GET ?userId=... → vrátí průměr + poslední ratingy
export async function GET(req: Request) {
  const url = new URL(req.url);
  const userId = url.searchParams.get("userId");
  if (!userId) return NextResponse.json({ error: "Missing userId" }, { status: 400 });

  const [avg, list] = await Promise.all([
    prisma.vendorRating.aggregate({ where:{ targetUserId:userId }, _avg:{ stars:true }, _count:true }),
    prisma.vendorRating.findMany({
      where:{ targetUserId:userId },
      orderBy:{ createdAt:"desc" },
      take: 20,
      select:{ id:true, stars:true, comment:true, createdAt:true, author:{ select:{ id:true, displayName:true, avatarUrl:true } } }
    })
  ]);
  const average = Number(avg._avg.stars ?? 0).toFixed(1);
  return NextResponse.json({ userId, average, count: avg._count, list });
}

// POST { targetUserId, stars(0-5), comment? } → vytvoří/aktualizuje hodnocení autora
export async function POST(req: Request) {
  const { user } = await requireSessionJson();
  const me = user.id;
  const body = await req.json().catch(()=>({}));
  const { targetUserId, stars, comment } = body || {};
  if (!targetUserId || typeof stars !== "number" || stars < 0 || stars > 5)
    return NextResponse.json({ error: "Bad payload" }, { status: 400 });
  if (targetUserId === me) return NextResponse.json({ error:"self_rating_forbidden" }, { status:403 });

  const rec = await prisma.vendorRating.upsert({
    where: { targetUserId_authorUserId: { targetUserId, authorUserId: me } },
    update: { stars, comment: comment?.toString().slice(0,500) ?? null },
    create: { targetUserId, authorUserId: me, stars, comment: comment?.toString().slice(0,500) ?? null },
    select: { id:true, stars:true, comment:true, createdAt:true }
  });

  try { (globalThis as any).io?.emit?.("vendor:rating:update", { userId: targetUserId }); } catch {}

  return NextResponse.json({ ok:true, rating: rec });
}
