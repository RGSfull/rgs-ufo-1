export type GlobalRole = 'SUPEROWNER' | 'USER'
export type GroupRole = 'OWNER' | 'ADMIN' | 'MODERATOR' | 'MEMBER'

const groupOrder: GroupRole[] = ['MEMBER', 'MODERATOR', 'ADMIN', 'OWNER']

export const hasGroupRole = (role: GroupRole, min: GroupRole) =>
  groupOrder.indexOf(role) >= groupOrder.indexOf(min)

export const isSuperowner = (globalRole?: GlobalRole) => globalRole === 'SUPEROWNER'
