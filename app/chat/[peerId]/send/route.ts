import { NextResponse } from "next/server";

export async function POST(
  req: Request,
  { params }: { params: { peerId: string } }
) {
  const { peerId } = params;
  const { text } = await req.json();

  // TODO: persist do DB (Prisma / messages)
  // await db.message.create({ data: { peerId, authorId, text } });

  return NextResponse.json({ ok: true, peerId, text });
}
