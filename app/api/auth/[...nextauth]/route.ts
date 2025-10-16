import NextAuth from 'next-auth'
import CredentialsProvider from 'next-auth/providers/credentials'
import { prisma } from '@/lib/db'
import { verifyPassword } from '@/lib/hash'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const handler = NextAuth({
	session: { strategy: 'jwt' },
	providers: [
		CredentialsProvider({
			name: 'Credentials',
			credentials: {
				email: { label: 'E-mail', type: 'email' },
				password: { label: 'Heslo', type: 'password' }
			},
			async authorize(creds) {
				if (!creds?.email || !creds.password) return null
				const user = await prisma.user.findUnique({ where: { email: creds.email } })
				if (!user || !user.passwordHash) return null
				const ok = await verifyPassword(creds.password, user.passwordHash)
				if (!ok) return null
				return {
					id: user.id,
					name: user.displayName || (user as any).username || user.email,
					email: user.email,
					globalRole: user.globalRole
				}
			}
		})
	],
	callbacks: {
		async jwt({ token, user }) {
			if (user) {
				token.sub = (user as any).id
				;(token as any).globalRole = (user as any).globalRole ?? (token as any).globalRole
			}
			return token
		},
		async session({ session, token }) {
			if (session?.user) {
				;(session.user as any).id = String(token.sub ?? '')
				;(session.user as any).globalRole = (token as any).globalRole ?? (session.user as any).globalRole
			}
			return session
		}
	},
	pages: { signIn: '/login' },
	secret: process.env.NEXTAUTH_SECRET
})

export { handler as GET, handler as POST }