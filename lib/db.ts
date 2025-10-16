import { PrismaClient } from '@prisma/client'
let _ttlStarted = false
import crypto from 'crypto'

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient | null }

let _prismaInstance: PrismaClient | null = globalForPrisma.prisma ?? null

function createPrisma(): PrismaClient {
	// Create a real PrismaClient and attach to global in dev for hot reload stability
	const p = new PrismaClient()
	if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = p
	return p
}

// Lazy init so import-time DB outages don't crash the server during build.
export function getPrisma(): PrismaClient {
	if (_prismaInstance) return _prismaInstance
	try {
		_prismaInstance = createPrisma()
		return _prismaInstance
	} catch (e) {
		// Normalize the error so callers can detect DB-unavailable vs application bugs
		const err = e as any
		const name = String(err?.name ?? 'Error')
		const message = String(err?.message ?? err)
		const wrapped: any = new Error(message)
		wrapped.name = name === 'PrismaClientInitializationError' ? name : 'PrismaClientInitializationError'
		throw wrapped
	}
}

// Backwards-compat export for existing imports that expect `prisma` variable.
// This will attempt lazy initialization when first used and throw a controlled error if DB is unreachable.
export const prisma: PrismaClient = new Proxy({} as PrismaClient, {
	get(_, prop) {
		const p = getPrisma()
		// @ts-ignore
		return (p as any)[prop]
	},
	apply(_, thisArg, args) {
		const p = getPrisma()
		return (p as any).apply(thisArg, args)
	}
})

// Spusť TTL janitor jednou na proces (i v devu bezpečně), pouze na serveru
if (typeof window === 'undefined' && !_ttlStarted) {
	_ttlStarted = true
	import('@/lib/ttl').then(mod => {
		try { mod.startTtlJanitor() } catch {}
	}).catch(() => {})
}

// Archivace WORM: po vytvoření DmMessage ulož záznam do ArchiveMessage (best-effort)
// Archivace WORM: po vytvoření DmMessage ulož záznam do ArchiveMessage (best-effort)
try {
	// If prisma is not initialized this will throw and be caught below; we avoid blocking startup.
	prisma.$use(async (params, next) => {
		const res = await next(params)
	try {
		const model = (params as any)?.model as string | undefined
		const action = (params as any)?.action as string | undefined
		if (model === 'DmMessage' && action === 'create') {
			const m: any = res
			// načti předchozí chain hash
			const prev = await (prisma as any).archiveMessage.findFirst({
				where: { threadId: m.threadId },
				orderBy: { createdAt: 'desc' },
				select: { chainHash: true }
			}).catch(() => null)
			const contentHash = crypto.createHash('sha256').update(String(m.content ?? '')).digest('hex')
			const prevHash = prev?.chainHash ?? ''
			const chainHash = crypto.createHash('sha256').update(`${prevHash}|${contentHash}|${m.id}|${m.createdAt?.toISOString?.() ?? ''}`).digest('hex')
			await (prisma as any).archiveMessage.create({
				data: {
					sourceId: m.id,
					threadId: m.threadId,
					authorId: m.authorId,
					content: String(m.content ?? ''),
					createdAt: m.createdAt ?? new Date(),
					contentHash,
					prevHash: prevHash || null,
					chainHash,
				}
			}).catch(() => {})
		}
	} catch {}
	return res
	})
} catch (e) {
	// If we can't attach middleware because DB is down at import time, log and continue.
	try { console.warn('Prisma middleware registration skipped (DB init failed):', (e as any)?.message ?? e); } catch {}
}
