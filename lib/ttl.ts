import { prisma } from "@/lib/db";

declare global {
  // eslint-disable-next-line no-var
  var __ttlJanitorStarted__: boolean | undefined;
}

export function startTtlJanitor() {
  // Safety: do nothing in browser/client bundles
  if (typeof window !== 'undefined') return;
  if (globalThis.__ttlJanitorStarted__) return;
  globalThis.__ttlJanitorStarted__ = true;

  const sweep = async () => {
    const now = new Date();
    try {
      await (prisma as any).dmMessage.updateMany({
        where: { expiresAt: { lt: now }, deletedAt: null },
        data: { deletedAt: now },
      });
      await prisma.message.updateMany({
        where: { expiresAt: { lt: now }, deletedAt: null },
        data: { deletedAt: now },
      });
    } catch {
      // ticho – nechceme blokovat proces
    }
  };

  // první průchod rychle, pak každé 3 s
  sweep();
  setInterval(sweep, 3000);
}
