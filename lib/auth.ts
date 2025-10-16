import Credentials from "next-auth/providers/credentials";
import { getServerSession } from "next-auth";
import type { Session } from "next-auth";
import { prisma } from "@/lib/db";
import { verifyPassword } from "@/lib/hash";

export const authOptions = {
  session: { strategy: "jwt" as const },
  providers: [
    Credentials({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Heslo", type: "password" }
      },
      async authorize(creds) {
        const email = String(creds?.email ?? "");
        const password = String(creds?.password ?? "");
        if (!email || !password) return null;

        const user = await prisma.user.findUnique({ where: { email } });
        if (!user) return null;

    // DB: passwordHash (argon2)
    const ok = await verifyPassword(password, user.passwordHash);
        if (!ok) return null;

        return {
          id: user.id,
          email: user.email,
          name: user.displayName ?? user.username ?? user.email,
          globalRole: user.globalRole
        };
      }
    })
  ],
  callbacks: {
    async jwt({ token, user }: any) {
      if (user) {
        token.sub = user.id;
        token.email = user.email;
        token.name = user.name;
        token.globalRole = user.globalRole ?? "USER";
      }
      return token;
    },
    async session({ session, token }: any) {
      if (session?.user) {
        session.user.id = String(token.sub ?? "");
        session.user.email = token.email ?? session.user.email ?? null;
        session.user.name = token.name ?? session.user.name ?? null;
        session.user.globalRole = token.globalRole ?? session.user.globalRole;
      }
      return session;
    }
  },
  pages: { signIn: "/login" },
  secret: process.env.NEXTAUTH_SECRET
} as const;

export function auth(): Promise<Session | null> {
  return getServerSession(authOptions as any);
}