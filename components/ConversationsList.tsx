"use client";
import useSWR from 'swr';
import { useEffect } from 'react';
import { socket } from '@/lib/socket';

const fetcher = (u: string) => fetch(u, { cache: 'no-store' }).then(r => r.json());

export default function ConversationsList() {
  const { data, mutate } = useSWR('/api/conversations', fetcher, { keepPreviousData: true, refreshInterval: 0 });
  const items = data?.items ?? [];
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        await fetch('/api/socket');
        if (!socket.connected) socket.connect();
        const onUpdate = () => mutate();
        socket.on('conversations:update', onUpdate);
        return () => { socket.off('conversations:update', onUpdate); };
      } catch {}
    })();
    return () => { active = false; };
  }, [mutate]);
  return (
    <div className="space-y-2">
      {items.map((c: any) => (
        <a key={c.threadId} href={`/chat/${c.peerId}`} className="block rounded-xl border border-white/10 p-3 hover:bg-white/5">
          <div className="flex items-center justify-between">
            <div className="font-semibold">{c.peerId}</div>
            {c.unread > 0 && (
              <span className="text-xs bg-pink-600/80 text-black px-2 py-0.5 rounded-full">{c.unread}</span>
            )}
          </div>
          <div className="text-sm opacity-70 truncate">{c.last?.content ?? '—'}</div>
        </a>
      ))}
      {items.length === 0 && (
        <div className="opacity-60 text-sm">Žádné konverzace zatím…</div>
      )}
    </div>
  );
}
