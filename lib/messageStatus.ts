export type Status = 'SENT' | 'DELIVERED' | 'READ' | 'FAILED'

export function statusForMe(m: any): Status {
  if ((m as any)?.failed) return 'FAILED'
  const rs: any[] = Array.isArray((m as any)?.receipts) ? (m as any).receipts : []
  if (rs.some(r => r?.status === 'READ')) return 'READ'
  if (rs.some(r => r?.status === 'DELIVERED')) return 'DELIVERED'
  return 'SENT'
}
