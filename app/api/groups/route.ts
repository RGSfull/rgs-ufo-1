import { prisma } from "@/lib/db";
import { json, requireSessionJson, ApiError } from "@/lib/guard";

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'
export async function GET() {
  try {
    const { user } = await requireSessionJson();
    const uid = String(user.id);

    // 1) Group IDs, kde jsem člen
    const myMemberships = await prisma.membership.findMany({ where: { userId: uid }, select: { groupId: true } });
    const groupIds = Array.from(new Set(myMemberships.map(m => m.groupId)));
    if (groupIds.length === 0) return json({ groups: [] });

    // 2) Metadata skupin + členové (pro DM detekci a peer)
    const groups = await prisma.group.findMany({
      where: { id: { in: groupIds } },
      select: {
        id: true,
        name: true,
        isChannel: true,
        createdAt: true,
        memberships: { select: { userId: true, user: { select: { id: true, displayName: true, email: true } } } },
      },
    });

    // 3) Poslední zprávy
    const messagesDesc = await prisma.message.findMany({
      where: {
        groupId: { in: groupIds },
        deletedAt: null,
        OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
      },
      orderBy: { createdAt: 'desc' },
      select: { id: true, groupId: true, content: true, createdAt: true, authorId: true },
    });
    const lastMsgByGroup = new Map<string, typeof messagesDesc[number]>();
    for (const msg of messagesDesc) {
      if (!lastMsgByGroup.has(msg.groupId)) {
        lastMsgByGroup.set(msg.groupId, msg);
        if (lastMsgByGroup.size === groupIds.length) break;
      }
    }

    // 4) Unread
    let unreadByGroup = new Map<string, number>();
    try {
      const unreadRaw = await prisma.message.groupBy({
        by: ['groupId'],
        where: {
          groupId: { in: groupIds },
          authorId: { not: uid },
          deletedAt: null,
          OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
          NOT: { seen: { some: { userId: uid } } },
        },
        _count: { _all: true },
      });
      unreadByGroup = new Map(unreadRaw.map(r => [r.groupId, r._count._all]));
    } catch {
      const fallbackMsgs = await prisma.message.findMany({
        where: {
          groupId: { in: groupIds },
          authorId: { not: uid },
          deletedAt: null,
          OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
        },
        select: { groupId: true, seen: { where: { userId: uid }, select: { userId: true } } },
      });
      for (const m of fallbackMsgs) {
        if (m.seen.length) continue;
        unreadByGroup.set(m.groupId, (unreadByGroup.get(m.groupId) ?? 0) + 1);
      }
    }

    // 5) Payload s isDM & peerUserId
    const results = groups.map(g => {
      const members = g.memberships;
      const isDM = !g.isChannel && members.length === 2;
      const peer = isDM ? members.find(m => m.userId !== uid)?.user : null;
      const peerDisplay = peer ? (peer.displayName || (peer.email?.split('@')[0] ?? 'Uživatel')) : null;
      const last = lastMsgByGroup.get(g.id);
      let preview: string | null = null;
      let previewAt: Date | null = null;
      if (last) {
        const text = last.content || null;
        preview = text || null;
        previewAt = last.createdAt;
      }
      return {
        id: g.id,
        title: g.name || peerDisplay || null,
        isChannel: g.isChannel ?? false,
        isDM,
        peerUserId: isDM && peer ? peer.id : null,
        peerDisplayName: peerDisplay,
        membersCount: members.length,
        lastMessage: last ? { id: last.id, text: last.content, authorId: last.authorId, createdAt: last.createdAt } : null,
        unread: unreadByGroup.get(g.id) || 0,
        updatedAt: g.createdAt, // původně updatedAt v návrhu – ve schématu není, použijeme createdAt
        createdAt: g.createdAt,
        preview,
        previewAt,
      };
    });

    results.sort((a, b) => {
      const at = a.previewAt ? new Date(a.previewAt).valueOf() : new Date(a.createdAt).valueOf();
      const bt = b.previewAt ? new Date(b.previewAt).valueOf() : new Date(b.createdAt).valueOf();
      return bt - at;
    });

    return json({ groups: results });
  } catch (e) {
    if (e instanceof ApiError) return json({ error: e.message }, { status: e.status });
    return json({ error: 'Internal error' }, { status: 500 });
  }
}