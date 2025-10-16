export type PresenceInfo = {
  lastSeen: number
  typingUntil: number
}

export type GroupState = {
  users: Map<string, PresenceInfo>
}

export const ONLINE_TTL_MS = 60_000
export const TYPING_TTL_MS = 6_000

declare global {
  // eslint-disable-next-line no-var
  var __presenceStore: Map<string, GroupState> | undefined
}

const store: Map<string, GroupState> = globalThis.__presenceStore ?? new Map()
if (!globalThis.__presenceStore) globalThis.__presenceStore = store

function getGroup(groupId: string): GroupState {
  let g = store.get(groupId)
  if (!g) {
    g = { users: new Map() }
    store.set(groupId, g)
  }
  return g
}

export function heartbeat(groupId: string, userId: string, typing: boolean): void {
  const g = getGroup(groupId)
  const now = Date.now()
  const prev = g.users.get(userId)
  const typingUntil = typing ? now + TYPING_TTL_MS : (prev?.typingUntil ?? 0)
  g.users.set(userId, { lastSeen: now, typingUntil })
}

export function getPresence(groupId: string): { online: string[]; typing: string[] } {
  const g = getGroup(groupId)
  const now = Date.now()
  const online: string[] = []
  const typing: string[] = []
  for (const [uid, p] of g.users) {
    if (now - p.lastSeen <= ONLINE_TTL_MS) online.push(uid)
    if (p.typingUntil > now) typing.push(uid)
  }
  return { online, typing }
}
