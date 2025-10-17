export const runtime = "nodejs";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET(_: Request, { params }:{ params:{ id: string } }) {
  const u = await prisma.user.findUnique({
    where: { id: params.id },
    select: {
      id: true, displayName: true, email: true, avatarUrl: true,
      bio: true,
      tag: true,
    }
  });
  if (!u) return NextResponse.json({ error: "not_found" }, { status: 404 });
  return NextResponse.json({ user: u }, { headers: { "cache-control": "no-store" } });
}
