'use client'

import { SessionProvider } from 'next-auth/react'
import dynamic from 'next/dynamic'
import type { ReactNode } from 'react'

const ProfileEditorModal = dynamic(() => import('@/components/profile/ProfileEditorModal'), { ssr: false })

export default function Providers({ children }: { children: ReactNode }) {
  return (
    <SessionProvider>
      {children}
      <ProfileEditorModal />
    </SessionProvider>
  )
}