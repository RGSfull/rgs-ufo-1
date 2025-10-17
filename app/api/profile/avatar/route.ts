export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireSessionJson } from "@/lib/guard";
import { createHash } from "crypto";
import fs from "node:fs/promises";
import path from "node:path";

const ROOT = process.env.UPLOAD_ROOT ?? path.join(process.cwd(), "storage", "uploads");
const MAX_SIZE = 3 * 1024 * 1024; // 3 MB
const ALLOWED = new Set(["image/jpeg", "image/png", "image/webp"]);

export async function POST(req: Request) {
  const { user } = await requireSessionJson();
  const form = await req.formData();
  const file = form.get("file") as File | null;
  if (!file) return NextResponse.json({ error: "No file" }, { status: 400 });

  if (!ALLOWED.has(file.type)) return NextResponse.json({ error: "Unsupported type" }, { status: 415 });
  if (file.size > MAX_SIZE) return NextResponse.json({ error: "Too large" }, { status: 413 });

  const ab = await file.arrayBuffer();
  const bytes = new Uint8Array(ab);
  const checksum = createHash("sha256").update(bytes).digest("hex");
  const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
  const rel = `${checksum.slice(0, 2)}/${checksum}.${ext}`;

  await fs.mkdir(path.join(ROOT, path.dirname(rel)), { recursive: true });
  await fs.writeFile(path.join(ROOT, rel), bytes);

  const fileUrl = `/api/files/${checksum}`;
  await prisma.user.update({ where: { id: user.id }, data: { avatarUrl: fileUrl } });
  await (prisma as any).upload
    ?.upsert?.({
      where: { checksum },
      update: { path: rel, mime: file.type, size: bytes.length, uploaderId: user.id },
      create: { checksum, path: rel, mime: file.type, size: bytes.length, uploaderId: user.id },
    })
    .catch(() => {});

  return NextResponse.json({ ok: true, avatarUrl: fileUrl });
}

export async function DELETE() {
  const { user } = await requireSessionJson();
  await prisma.user.update({ where: { id: user.id }, data: { avatarUrl: null } });
  return NextResponse.json({ ok: true });
}
