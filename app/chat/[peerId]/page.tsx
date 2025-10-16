"use client";
import RoomClient from "@/components/chat/RoomClient";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/useAuth";
import ChatPeerHeader from '@/components/chat/ChatPeerHeader';

type Props = { params: { peerId: string } };

export default function ChatDetailPage({ params }: Props) {
  const router = useRouter();
  const { user, isAuthed, status } = useAuth() as any;
  const selfId: string | undefined = user?.id;
  const { peerId } = params;
  const [threadId, setThreadId] = useState<string | null>(null);

  // Resolve threadId purely on client
  useEffect(() => {
    if (!isAuthed || !peerId) return;
    (async () => {
      const r = await fetch(`/api/dm/thread?peerId=${encodeURIComponent(peerId)}&create=1`, { cache: "no-store" });
      if (r.ok) {
        const j = await r.json();
        setThreadId(j.threadId || null);
      } else {
        router.push("/contacts");
      }
    })();
  }, [isAuthed, peerId, router]);

  if (status === 'loading') return null;
  if (!isAuthed || !selfId) return null;
  if (!threadId) return null;

  const initial: any[] = [];
  return (
    <main className="space-y-4">
      <ChatPeerHeader peerId={peerId} />
      <RoomClient threadId={threadId} peerId={peerId} selfId={selfId} initial={initial as any} />
    </main>
  );
}
