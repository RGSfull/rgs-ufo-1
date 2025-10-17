import { ApiError, requireSuperowner } from "@/lib/guard";
import { prisma } from "@/lib/db";

// výstupní tvar jedné zprávy v exportu
type ExportMsg = {
  id: string;
  type: "text" | "image";
  content: string;              // text nebo URL média
  authorId: string;
  groupId: string;
  groupName?: string;
  createdAt: string;            // ISO
  expiresAt?: string | null;
  mediaUrl?: string | null;
  mediaType?: string | null;
  mediaSize?: number | null;
};

function mapToExport(
  m: {
    id: string;
    groupId: string;
    authorId: string;
    content: string;
    createdAt: Date;
    expiresAt: Date | null;
    mediaUrl: string | null;
    mediaType: string | null;
    mediaSize: number | null;
    group?: { name: string };
  }
): ExportMsg {
  const isImage = !!m.mediaUrl && (!m.content || !m.content.trim());
  const type: "text" | "image" = isImage ? "image" : "text";
  const content = isImage ? (m.mediaUrl as string) : (m.content ?? "");

  return {
    id: m.id,
    type,
    content,
    authorId: m.authorId,
    groupId: m.groupId,
    groupName: m.group?.name,
    createdAt: m.createdAt.toISOString(),
    expiresAt: m.expiresAt ? m.expiresAt.toISOString() : null,
    mediaUrl: m.mediaUrl,
    mediaType: m.mediaType,
    mediaSize: m.mediaSize
  };
}

function parseDate(s: string | null): Date | undefined {
  if (!s) return undefined;
  const d = new Date(s);
  return isNaN(d.getTime()) ? undefined : d;
}

export async function GET(req: Request) {
  // 0) autorizace
  try {
    await requireSuperowner();
  } catch (error) {
    if (error instanceof ApiError) {
      return new Response(error.message, { status: error.status });
    }
    throw error;
  }

  const { searchParams } = new URL(req.url);
  const groupId = (searchParams.get("groupId") || "").trim();
  const authorId = (searchParams.get("authorId") || "").trim();
  const from = parseDate(searchParams.get("from")); // ISO datum/čas
  const to = parseDate(searchParams.get("to"));     // ISO datum/čas
  const order = (searchParams.get("order") || "asc").toLowerCase() === "desc" ? "desc" : "asc";

  if (!groupId) {
    return new Response("Bad Request: require ?groupId=…", { status: 400 });
  }

  // 1) načteme zprávy dané skupiny v rozsahu
  const msgs = await prisma.message.findMany({
    where: {
      groupId,
      ...(authorId ? { authorId } : {}),
      ...(from || to
        ? {
            createdAt: {
              ...(from ? { gte: from } : {}),
              ...(to ? { lte: to } : {})
            }
          }
        : {})
    },
    orderBy: { createdAt: order as "asc" | "desc" },
    include: { group: { select: { name: true } } }
  });

  const exported = msgs.map(mapToExport);

  // 2) metadata exportu + hlavičky pro stažení
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const fname = `chat-group-${groupId}-${stamp}.json`;

  const body = JSON.stringify(
    {
      source: "innercircle-export",
      at: new Date().toISOString(),
      scope: { groupId, ...(authorId ? { authorId } : {}) },
      range: {
        from: from ? from.toISOString() : null,
        to: to ? to.toISOString() : null
      },
      count: exported.length,
      order,
      messages: exported
    },
    null,
    2
  );

  return new Response(body, {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="${fname}"`,
      "Cache-Control": "no-store"
    }
  });
}