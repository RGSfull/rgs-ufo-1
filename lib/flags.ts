import "server-only";
import { prisma } from "@/lib/db";

// Hard kill-switch přes ENV (přebije úplně všechno)
export const MESSAGING_CORE_ONLY = process.env.MESSAGING_CORE_ONLY === "true";

// Lokální paměť na 10s (nezatěžovat DB)
let cache: Record<string, boolean> = {};
let cacheUntil = 0;

export async function isEnabled(key: string): Promise<boolean> {
  try {
    if (MESSAGING_CORE_ONLY) return false; // core-only režim
    const now = Date.now();
    if (now < cacheUntil) return !!cache[key];
    // featureFlag model je volitelný – pokud neexistuje, ticho a false
    const rows = await (prisma as any).featureFlag.findMany({ select: { key: true, enabled: true } }).catch(() => []);
    cache = Object.fromEntries((rows as any[]).map((r: any) => [r.key, !!r.enabled]));
    cacheUntil = now + 10_000;
    return !!cache[key];
  } catch {
    return false;
  }
}

// Canary rollout (např. 10 % uživatelů)
export async function isCanary(key: string, userId: string, pct = 10): Promise<boolean> {
  if (MESSAGING_CORE_ONLY) return false;
  let h = 0; for (let i = 0; i < userId.length; i++) h = (h * 31 + userId.charCodeAt(i)) % 100;
  return (await isEnabled(key)) && h < pct;
}
