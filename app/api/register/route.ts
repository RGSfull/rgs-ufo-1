import { json } from "@/lib/guard";
import { prisma } from "@/lib/db";
import { hashPassword } from "@/lib/hash";
import { Prisma } from '@prisma/client'

export const runtime = 'nodejs'

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({} as any));
    const email = String(body?.email ?? '')
    const password = String(body?.password ?? '')
    const displayName = typeof body?.displayName === 'string' ? body.displayName.trim() : undefined

    if (!email || !password) return json({ error: "missing email/password" }, { status: 400 });

    const exists = await prisma.user.findUnique({ where: { email } });
    if (exists) return json({ error: "email exists" }, { status: 409 });

    const passwordHash = await hashPassword(password);
    const user = await prisma.user.create({
      data: { email, passwordHash, globalRole: "USER", displayName: displayName || null },
      select: { id: true, email: true, displayName: true }
    });

    return json({ ok: true, user }, { status: 201 });
  } catch (e: any) {
    try { console.error('register failed', e && e.stack ? e.stack : e); } catch {}
    // If Prisma client couldn't initialize (DB down / bad creds), return 503 so caller
    // knows it's a temporary infrastructure issue instead of a validation bug.
    const name = String(e?.name ?? '')
    const msg = String(e?.message ?? '')
    if (name === 'PrismaClientInitializationError' || /Authentication failed/i.test(msg) || /connect ECONNREFUSED/i.test(msg)) {
      return json({ error: 'database-unavailable', detail: 'Unable to connect to the database. Check DATABASE_URL and that Postgres is running.' }, { status: 503 });
    }

    return json({ error: 'registration failed', detail: String(e?.message ?? e) }, { status: 500 });
  }
}