import { requireSessionJson } from "@/lib/guard";
import { createWriteStream, existsSync, mkdirSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { join, extname } from "node:path";

export const runtime = "nodejs";
const UPDIR = join(process.cwd(), "uploads");

export async function POST(req: Request) {
  await requireSessionJson();

  const form = await req.formData();
  const file = form.get("file");
  if (!(file instanceof File)) return new Response("file required", { status: 400 });

  if (!existsSync(UPDIR)) mkdirSync(UPDIR, { recursive: true });

  const ext = extname((file as any).name || "") || ".bin";
  const name = `${randomUUID()}${ext}`;
  const filepath = join(UPDIR, name);

  const buf = Buffer.from(await file.arrayBuffer());
  await new Promise<void>((res, rej) =>
    createWriteStream(filepath).once("error", rej).once("finish", () => res()).end(buf)
  );

  return Response.json({ url: `/uploads/${name}` });
}