export async function postDm(toUserId: string, content: string, opts?: { parentId?: string; expiresInSec?: number }) {
  const res = await fetch('/api/messages', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ toUserId, content, ...opts }),
  })
  if (!res.ok) {
    const txt = await res.text().catch(() => '')
    throw new Error(txt || 'send_failed')
  }
  return res.json() as Promise<{ ok: true; message: any; threadId: string }>
}
