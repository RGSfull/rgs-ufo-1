import type { PropsWithChildren } from 'react'

type AuthCardProps = PropsWithChildren<{
  title?: string
  className?: string
}>

export default function AuthCard({ title = 'INNER CIRCLE', className = '', children }: AuthCardProps) {
  return (
    <div className={`auth-card mx-auto w-full max-w-md p-7 rounded-2xl ${className}`}>
      <h1 className="auth-head text-center mb-6">{title}</h1>
      {children}
    </div>
  )
}
