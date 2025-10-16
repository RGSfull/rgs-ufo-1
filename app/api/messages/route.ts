export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

import { prisma } from '@/lib/db'
import { requireSessionJson, ApiError, json } from '@/lib/guard'
import { ensureDmThread } from '@/lib/dm'
import { isEnabled, isCanary } from '@/lib/flags'
import { coerceContent, validateSendDmCore } from '@/lib/schemas'
import { audit } from '@/lib/audit'
import { applyEffects } from '@/lib/effects'

// GET /api/messages?groupId=...
export async function GET(req: Request) {
  try {
    const { user } = await requireSessionJson()
    const meId = user.id
    const { searchParams } = new URL(req.url)
    const threadId = searchParams.get('threadId')
    const groupId = searchParams.get('groupId') || ''

  if (threadId) {
      // DM thread-based messages
      const t = await (prisma as any).dmThread.findUnique({ where: { id: threadId }, select: { id: true, aUserId: true, bUserId: true } })
      if (!t) throw new ApiError(404, 'Thread not found')
      if (t.aUserId !== meId && t.bUserId !== meId) throw new ApiError(403, 'Forbidden')

      // CORE: jen živé zprávy (bez smazaných a neexpirované)
      const now = new Date()
      const items = await (prisma as any).dmMessage.findMany({
        where: { threadId: threadId, deletedAt: null, OR: [{ expiresAt: null }, { expiresAt: { gt: now } }] },
        orderBy: { createdAt: 'asc' },
        select: {
          id: true,
          content: true,
          authorId: true,
          createdAt: true,
          editedAt: true,
          expiresAt: true,
          receipts: { where: { userId: meId }, select: { userId: true, status: true, at: true } },
          parent: { select: { id: true, content: true, authorId: true } },
          reactions: { select: { emoji: true, userId: true } },
        },
        take: 1000,
      })
      // Micro-effects after read (best-effort)
      try { await applyEffects({ phase: 'afterRead', userId: meId, threadId, payload: { items } }) } catch {}
      try {
        const expOn = await isEnabled('messaging_extras')
        if (expOn) {
          // Označ jako DELIVERED zprávy od protistrany, které ještě nemají DELIVERED/READ pro mě
          const needDelivered: string[] = []
          for (const m of items as any[]) {
            if (m.authorId === meId) continue
            const has = Array.isArray(m.receipts) && m.receipts.some((r: any) => r.userId === meId && (r.status === 'DELIVERED' || r.status === 'READ'))
            if (!has) needDelivered.push(m.id)
          }
          if (needDelivered.length) {
            try {
              await (prisma as any).messageReceipt.createMany({
                data: needDelivered.map(id => ({ messageId: id, userId: meId, status: 'DELIVERED' })),
                skipDuplicates: true,
              })
              // doplň nově vytvořené receipt i do návratové hodnoty (lokálně)
              const nowAt = new Date()
              for (const m of items as any[]) {
                if (needDelivered.includes(m.id)) {
                  if (!Array.isArray(m.receipts)) (m as any).receipts = []
                  ;(m as any).receipts.push({ userId: meId, status: 'DELIVERED', at: nowAt })
                }
              }
              try {
                // Pro okamžitý update u odesílatele pošleme socket event do roomky
                ;(globalThis as any).io?.to?.(`dm:${threadId}`)?.emit?.('message:delivered', { threadId, messageIds: needDelivered, by: meId, at: nowAt })
              } catch {}
            } catch (e) {
              await audit({ actorId: meId, action: 'DELIVERED_ENRICH_FAILED', targetId: threadId, meta: { error: String(e) } })
            }
          }
        }
      } catch (e) {
        await audit({ actorId: meId, action: 'EXTRA_READ_FAILED', targetId: threadId, meta: { error: String(e) } })
      }
      return json({ threadId, items: (items as any).map((m: any) => ({ id: m.id, text: m.content, authorId: m.authorId, createdAt: m.createdAt, editedAt: m.editedAt ?? null, expiresAt: m.expiresAt, receipts: m.receipts ?? [], parent: m.parent ? { id: m.parent.id, authorId: m.parent.authorId, text: m.parent.content } : null, reactions: Array.isArray(m.reactions) ? m.reactions : [] })) })
    }

    if (!groupId) throw new ApiError(400, 'groupId required')

    const member = await prisma.membership.findUnique({ where: { userId_groupId: { userId: meId, groupId } }, select: { id: true } })
    if (!member) throw new ApiError(403, 'Forbidden')

    const now = new Date()
    const messages = await prisma.message.findMany({
      where: {
        groupId,
        deletedAt: null,
        OR: [
          { expiresAt: null },
          { expiresAt: { gt: now } },
        ],
      },
      orderBy: { createdAt: 'asc' },
      select: { id: true, content: true, authorId: true, createdAt: true, expiresAt: true },
      take: 1000,
    })

    const group = await prisma.group.findUnique({ where: { id: groupId }, select: { id: true, name: true, isChannel: true } })

    return json({ me: meId, group: group ? { id: group.id, title: group.name, isChannel: group.isChannel } : null, messages: messages.map(m => ({ id: m.id, text: m.content, authorId: m.authorId, createdAt: m.createdAt, expiresAt: m.expiresAt })) })
  } catch (e) {
    if (e instanceof ApiError) return json({ error: e.message }, { status: e.status })
    return json({ error: 'Internal error' }, { status: 500 })
  }
}

// POST /api/messages { groupId, text }
export async function POST(req: Request) {
  try {
    const { user } = await requireSessionJson()
    const meId = user.id
    const rawBody = await req.json().catch(() => ({} as any))
    const body = coerceContent(rawBody)
  const { groupId, threadId, toUserId, expiresInSec, nonce } = body
    const valid = validateSendDmCore(body)
    if (!valid.ok) return json({ error: 'Bad payload', issues: valid.issues }, { status: 400 })

    // DM thread-based create
    if (threadId || toUserId) {
      let t = null as any
      if (threadId) {
        t = await (prisma as any).dmThread.findUnique({ where: { id: threadId }, select: { id: true, aUserId: true, bUserId: true } })
        if (!t) throw new ApiError(404, 'Thread not found')
        if (t.aUserId !== meId && t.bUserId !== meId) throw new ApiError(403, 'Forbidden')
      } else if (toUserId) {
        t = await ensureDmThread(meId, String(toUserId))
      }

      // TTL server-autorita: spočítej expiresAt (preferuj body.expiresInSec; jinak fallback z DM skupiny messageTtlSeconds)
      let ttlSeconds = 0
      const reqTtl = Number(expiresInSec ?? 0)
      if (Number.isFinite(reqTtl) && reqTtl > 0) ttlSeconds = Math.floor(reqTtl)
      if (!ttlSeconds || ttlSeconds <= 0) {
        try {
          const otherId = t.aUserId === meId ? t.bUserId : t.aUserId
          const g = await (prisma as any).group.findFirst({
            where: { isChannel: false, memberships: { some: { userId: meId } }, AND: { memberships: { some: { userId: otherId } } } },
            select: { id: true, messageTtlSeconds: true },
          })
          const fallback = Number((g as any)?.messageTtlSeconds ?? 0) || 0
          if (fallback > 0) ttlSeconds = Math.floor(fallback)
        } catch {}
      }
      const expiresAt = ttlSeconds > 0 ? new Date(Date.now() + ttlSeconds * 1000) : null

      // CORE: vždy perzistuj základní zprávu (včetně TTL) a rovnou načti parent+reactions+receipts (pro mě)
      const created = await (prisma as any).dmMessage.create({
        data: { threadId: t.id, authorId: meId, content: valid.data.content, parentId: valid.data.parentId ?? null, expiresAt },
        include: {
          parent: { select: { id: true, content: true, authorId: true } },
          reactions: { select: { emoji: true, userId: true } },
          receipts: { where: { userId: meId }, select: { userId: true, status: true, at: true } },
        },
      })
      // Micro-effects after persist (best-effort)
  try { await applyEffects({ phase: 'afterPersist', userId: meId, threadId: t.id, payload: { msg: { id: created.id } } }) } catch {}

      // EXTRAS: best-effort (TTL atd.)
      try {
        const expOn = (await isEnabled('messaging_extras')) || (await isCanary('messaging_extras_canary', meId, 10))
        if (expOn) {
          // receipts: označ protistraně jako SENT
          const otherId = t.aUserId === meId ? t.bUserId : t.aUserId
          try {
            await (prisma as any).messageReceipt.createMany({ data: [{ messageId: created.id, userId: otherId, status: 'SENT' }], skipDuplicates: true })
          } catch (e) {
            await audit({ actorId: meId, action: 'RECEIPT_SENT_FAILED', targetId: created.id, meta: { error: String(e) } })
          }
        }
      } catch (e) {
        await audit({ actorId: meId, action: 'EXTRA_FAILED', targetId: created.id, meta: { error: String(e) } })
      }

      // Server-side realtime: po perzistenci pošli události do místnosti
      try {
        // Emituj plnou zprávu, včetně parent preview a reakcí, ve tvaru kompatibilním s klientem (text místo content)
        const wireMsg = {
          id: created.id,
          authorId: created.authorId,
          text: created.content,
          createdAt: created.createdAt,
          expiresAt: created.expiresAt,
          receipts: Array.isArray((created as any).receipts) ? (created as any).receipts : [],
          reactions: Array.isArray((created as any).reactions) ? (created as any).reactions : [],
          parent: created.parent ? { id: created.parent.id, authorId: created.parent.authorId, text: created.parent.content } : null,
        }
        ;(globalThis as any).io?.to?.(`dm:${t.id}`)?.emit?.('message:new', { threadId: t.id, message: wireMsg })
        ;(globalThis as any).io?.to?.(`dm:${t.id}`)?.emit?.('ttl:update', expiresAt ? Math.round(((expiresAt as any).getTime?.() ?? new Date(expiresAt as any).getTime() - Date.now()) / 1000) : null)
        ;(globalThis as any).io?.emit?.('conversations:update', { threadId: t.id })
      } catch {}
      return json({ ok: true, threadId: t.id, message: { id: created.id, text: created.content, authorId: created.authorId, createdAt: created.createdAt, expiresAt: created.expiresAt, parent: created.parent ? { id: created.parent.id, authorId: created.parent.authorId, text: created.parent.content } : null, reactions: Array.isArray((created as any).reactions) ? (created as any).reactions : [], receipts: Array.isArray((created as any).receipts) ? (created as any).receipts : [], nonce: nonce ?? null } }, { status: 201 })
    }

    // Group-based create (legacy)
    if (!groupId) throw new ApiError(400, 'groupId required')

    const member = await prisma.membership.findUnique({ where: { userId_groupId: { userId: meId, groupId } }, select: { id: true } })
    if (!member) throw new ApiError(403, 'Forbidden')

    const grp = await prisma.group.findUnique({ where: { id: groupId } })
    const ttlRaw: any = (grp as any)?.messageTtlSeconds ?? (grp as any)?.ttlSeconds ?? 0
    const ttl = Number(ttlRaw ?? 0)
    const expiresAt = ttl > 0 ? new Date(Date.now() + ttl * 1000) : null

    const msg = await prisma.message.create({
      data: { groupId, authorId: meId, content: valid.ok ? valid.data.content : String(body?.content ?? body?.text ?? ''), type: 'USER', expiresAt },
      select: { id: true, content: true, authorId: true, createdAt: true, expiresAt: true },
    })
    return json({ message: { id: msg.id, text: msg.content, authorId: msg.authorId, createdAt: msg.createdAt, expiresAt: msg.expiresAt } }, { status: 201 })
  } catch (e) {
    if (e instanceof ApiError) return json({ error: e.message }, { status: e.status })
    return json({ error: 'Internal error' }, { status: 500 })
  }
}