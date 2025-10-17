// Lehký validační modul pro core kontrakt

export type SendDmCore = {
  toUserId: string;
  content: string;
  parentId?: string | null;
};

export function coerceContent(body: any): SendDmCore & Record<string, any> {
  const content = (body?.content ?? body?.text ?? "").toString();
  const toUserId = (body?.toUserId ?? body?.peerId ?? "").toString();
  const parentId = body?.parentId ? String(body.parentId) : undefined;
  return { ...body, content, toUserId, parentId } as any;
}

export function validateSendDmCore(b: any): { ok: true; data: SendDmCore } | { ok: false; issues: string[] } {
  const issues: string[] = [];
  if (!b || typeof b !== 'object') issues.push('Payload must be an object');
  if (!b?.toUserId || typeof b.toUserId !== 'string' || b.toUserId.trim().length < 1) issues.push('toUserId required');
  if (!b?.content || typeof b.content !== 'string' || b.content.trim().length < 1) issues.push('content required');
  if (issues.length) return { ok: false, issues };
  return { ok: true, data: { toUserId: b.toUserId, content: b.content.trim(), parentId: b.parentId ?? null } };
}
