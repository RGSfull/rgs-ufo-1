"use client";
import { useEffect, useState } from "react";
import Avatar from "@/components/ui/Avatar";
import ProfileSlideOver from "../profile/ProfileSlideOver";
import ProfileActions from "@/components/ProfileActions";

export default function ChatPeerHeader({ peerId }: { peerId: string }) {
  const [open, setOpen] = useState(false);
  const [peer, setPeer] = useState<{displayName?: string|null; email?: string; avatarUrl?: string|null} | null>(null);

  useEffect(() => {
    let live = true;
    (async () => {
      const r = await fetch(`/api/users/${peerId}/public`, { cache: "no-store" });
      const j = await r.json();
      if (live) setPeer(j.user || null);
    })();
    return () => { live = false; };
  }, [peerId]);

  // fetch viewer-specific flags for actions
  const [relation, setRelation] = useState<any | null>(null);
  useEffect(() => {
    let live = true;
    (async () => {
      try {
        const r = await fetch(`/api/users/${peerId}/status`, { cache: "no-store" });
        if (!live) return;
        if (r.ok) {
          const j = await r.json();
          // status endpoint returns relation as NONE/OUTGOING/INCOMING/CONFIRMED — map to our relation shape
          let rel: any = { iSent: null, heSent: null, isMutual: false, contactCount: j.contactCount ?? 0 };
          if (j.relation === 'CONFIRMED') rel = { iSent: 'CONFIRMED', heSent: 'CONFIRMED', isMutual: true, contactCount: j.contactCount ?? 0 };
          else if (j.relation === 'OUTGOING') rel = { iSent: 'PENDING', heSent: null, isMutual: false, contactCount: j.contactCount ?? 0 };
          else if (j.relation === 'INCOMING') rel = { iSent: null, heSent: 'PENDING', isMutual: false, contactCount: j.contactCount ?? 0 };
          setRelation(rel);
        }
      } catch {}
    })();
    return () => { live = false; };
  }, [peerId]);

  if (!peer) return null;

  return (
    <div className="px-3 py-2 border-b border-white/10 bg-black/20 backdrop-blur flex items-center gap-2">
      <button onClick={() => setOpen(true)} className="flex items-center gap-2 group">
        <Avatar src={peer.avatarUrl ?? undefined} fallback={peer.displayName ?? peer.email ?? "U"} size={32}/>
        <div className="text-left">
          <div className="text-sm font-medium leading-tight group-hover:underline truncate">
            {peer.displayName ?? peer.email}
          </div>
          <div className="text-xs opacity-70 truncate">{peer.email}</div>
        </div>
      </button>

      <div className="ml-auto">
        {relation && peerId && (
          <ProfileActions
            userId={peerId}
            relation={relation}
          />
        )}
      </div>

      {/* slide-over panel profilu */}
      {open && <ProfileSlideOver userId={peerId} onClose={() => setOpen(false)} />}
    </div>
  );
}
