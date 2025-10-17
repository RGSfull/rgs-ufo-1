// API-safe NextAuth options for pages/api and Socket.IO handlers
// IMPORTANT: Do NOT import modules with `import 'server-only'` here
import type { NextAuthOptions } from "next-auth";
import Credentials from "next-auth/providers/credentials";

export const authOptionsApi: NextAuthOptions = {
  session: { strategy: "jwt" },
  providers: [
    // Minimal no-op credentials provider; not used for sign-in here,
    // but keeps NextAuth typing and decode/encode logic consistent.
    Credentials({
      name: "noop",
      credentials: {},
      async authorize() {
        return null;
      },
    }),
  ],
  // No providers here to avoid pulling server-only deps; not needed to validate JWT sessions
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
        (session.user as any).id = String(token.sub ?? "");
        session.user.email = (token as any).email ?? session.user.email ?? null;
        session.user.name = (token as any).name ?? session.user.name ?? null;
        (session.user as any).globalRole = (token as any).globalRole ?? (session.user as any).globalRole;
      }
      return session;
    },
  },
  pages: { signIn: "/login" },
  secret: process.env.NEXTAUTH_SECRET,
};
