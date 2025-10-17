export const runtime = "nodejs";
import { NextResponse } from "next/server";
import { requireSessionJson } from "@/lib/guard";
import { safeUpsertContact } from "@/lib/defensive";

export async function POST(_: Request, { params }:{ params:{ id:string }}) {
  const { user } = await requireSessionJson();
  const res = await safeUpsertContact(user.id, params.id);
  if (!res.ok) return NextResponse.json(res, { status: 501 });
  return NextResponse.json({ ok: true });
}
