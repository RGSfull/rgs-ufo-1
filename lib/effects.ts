import { prisma } from "@/lib/db"

// Kill-switch přes ENV (vrací core-only chování)
const CORE_ONLY = process.env.MESSAGING_CORE_ONLY === "true"

export type Phase = "afterPersist" | "afterRead"
export type Ctx = { phase: Phase; userId: string; threadId: string; payload: any }

async function ttlEffect(_ctx: Ctx) {
  // TTL je řešené při POST persistenci – placeholder pro budoucí rozšíření
}

async function receiptsEffect(ctx: Ctx) {
  if (ctx.phase === "afterPersist") {
    const { msg } = ctx.payload as { msg: { id: string } }
    // Označ zprávu jako SENT pro autora (idempotentně)
    try {
      await (prisma as any).messageReceipt.createMany({
        data: [{ messageId: msg.id, userId: ctx.userId, status: "SENT" }],
        skipDuplicates: true,
      })
    } catch {}
  }
  if (ctx.phase === "afterRead") {
    const items = (ctx.payload?.items ?? []) as Array<{ id: string; authorId: string; receipts?: any[] }>
    const foreign = items
      .filter((m) => m.authorId !== ctx.userId)
      .filter((m) => !Array.isArray(m.receipts) || !m.receipts.some((r: any) => r?.status === "DELIVERED" || r?.status === "READ"))
      .map((m) => m.id)
    if (foreign.length) {
      try {
        await (prisma as any).messageReceipt.createMany({
          data: foreign.map((id) => ({ messageId: id, userId: ctx.userId, status: "DELIVERED" })),
          skipDuplicates: true,
        })
      } catch {}
    }
  }
}

async function reactionsEffect(_ctx: Ctx) {
  // UI řeší toggle, best-effort realtime zůstává na API/socketu – placeholder
}

// Aktivní efekty – jednoduché zap/vyp
const ACTIVE = [
  receiptsEffect,
  // ttlEffect,
  // reactionsEffect,
]

export async function applyEffects(ctx: Ctx) {
  if (CORE_ONLY) return
  for (const fx of ACTIVE) {
    try {
      await fx(ctx)
    } catch {
      // best-effort: nikdy nerozbít core
    }
  }
}
