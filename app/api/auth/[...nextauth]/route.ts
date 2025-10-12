import NextAuth from "next-auth"
import CredentialsProvider from "next-auth/providers/credentials"
import { prisma } from "@/lib/db"
import { verify } from "argon2"

const handler = NextAuth({
  providers: [
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        email: { label: "E-mail", type: "email" },
        password: { label: "Heslo", type: "password" },
      },
      async authorize(creds) {
        if (!creds?.email || !creds.password) return null
        const user = await prisma.user.findUnique({ where: { email: creds.email } })
        if (!user) return null
        const valid = await verify(user.passwordHash, creds.password)
        if (!valid) return null
        return { id: user.id, name: user.displayName || user.email, email: user.email, globalRole: user.globalRole }
      },
    }),
  ],
  callbacks: {
    async session({ session, token }) {
      if (token?.sub) session.user.id = token.sub
      if (token?.globalRole) session.user.globalRole = token.globalRole
      return session
    },
    async jwt({ token, user }) {
      if (user) {
        token.sub = user.id
        token.globalRole = (user as any).globalRole
      }
      return token
    },
  },
  session: { strategy: "jwt" },
  secret: process.env.NEXTAUTH_SECRET,
})

export { handler as GET, handler as POST }