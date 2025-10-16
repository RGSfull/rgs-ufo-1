import { prisma } from "@/lib/db";

type AuditEvent = {
  actorId?: string | null;
  action: string;
  targetId?: string | null;
  meta?: any;
};

export async function audit(evt: AuditEvent) {
  try {
    // Pokud není model v DB, ticho selhat.
    await (prisma as any).auditLog.create({
      data: {
        actorId: evt.actorId ?? null,
        action: evt.action,
        targetId: evt.targetId ?? null,
        meta: JSON.stringify(evt.meta ?? null),
      },
    }).catch(() => {});
  } catch {
    // ignore
  }
}
