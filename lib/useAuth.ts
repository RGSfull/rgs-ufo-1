'use client'

import { useMemo } from 'react'
import { useSession } from 'next-auth/react'

export type AuthUser = {
  id: string
  email?: string | null
  name?: string | null
  image?: string | null
  globalRole?: string | null
}

export type UseAuthResult =
  | { status: 'loading'; user: null; isAuthed: false }
  | { status: 'unauthenticated'; user: null; isAuthed: false }
  | { status: 'authenticated'; user: AuthUser; isAuthed: true }

/**
 * Jednotný bezpečný přístup k session na klientu.
 * - Žádné TS varování na session.user
 * - isAuthed pro jednoduché Zweigovy podmínky v UI
 */
export function useAuth(): UseAuthResult {
  const { data: session, status } = useSession()
  // typová pomoc: user z NextAuth nemá v typech "id", ale my ho doplňujeme v session callbacku
  const hasIdUser = (u: unknown): u is AuthUser => !!u && typeof (u as any).id === 'string' && (u as any).id.length > 0

  return useMemo<UseAuthResult>(() => {
    if (status === 'loading') return { status, user: null, isAuthed: false }
    if (status === 'unauthenticated' || !hasIdUser(session?.user))
      return { status: 'unauthenticated', user: null, isAuthed: false }
    return { status: 'authenticated', user: session.user as AuthUser, isAuthed: true }
  }, [session, status])
}
