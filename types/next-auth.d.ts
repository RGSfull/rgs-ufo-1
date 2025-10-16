import { DefaultSession } from 'next-auth'

declare module 'next-auth' {
  interface Session {
    user: {
      id: string
      globalRole?: string | null
    } & DefaultSession['user']
  }

  interface User {
    id: string
    globalRole?: string | null
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    id?: string
    globalRole?: string | null
  }
}
