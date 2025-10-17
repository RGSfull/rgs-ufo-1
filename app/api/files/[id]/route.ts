export const runtime = "nodejs";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import fs from "node:fs/promises";
import path from "node:path";

const ROOT = process.env.UPLOAD_ROOT ?? path.join(process.cwd(), "storage", "uploads");

export async function GET(_: Request, { params }: { params: { id: string } }) {
  const rec = await (prisma as any).upload?.findUnique?.({ where: { checksum: params.id } }).catch(() => null);
  if (!rec?.path) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const buf = await fs.readFile(path.join(ROOT, rec.path));
  const bytes = new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength);
  return new NextResponse(bytes as any, {
    headers: {
      "content-type": rec.mime || "application/octet-stream",
      "cache-control": "public, max-age=31536000, immutable",
    },
  });
}
