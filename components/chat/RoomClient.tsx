"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { socket } from "@/lib/socket";
import { dmRoomId } from "@/lib/room";
import { statusForMe } from "@/lib/messageStatus";
import Bubble from "@/components/chat/Bubble";
import { useAuth } from "@/lib/useAuth";

type Msg = {
  id: string;
  authorId: string;
  text: string;
  createdAt: number | string;
  expiresAt?: string | Date | null;
  nonce?: string;
  receipts?: { userId: string; status: 'SENT' | 'DELIVERED' | 'READ' | 'FAILED'; at?: string | Date }[];
  parent?: { id: string; authorId?: string; text?: string; content?: string } | null;
  reactions?: { emoji: string; userId: string }[];
};

const TTL_PRESETS = [
  { label: "Vypnuto", value: 0 },
  { label: "5 s", value: 5 },
  { label: "1 min", value: 60 },
  { label: "5 min", value: 300 },
  { label: "1 hod", value: 3600 },
  { label: "24 h", value: 86400 },
] as const;

export default function RoomClient({
  threadId,
  peerId,
  selfId,
  initial = [],
}: {
  threadId: string; // DM thread id
  peerId: string; // identifikace protistrany (pro TTL nastavení legacy endpointu)
  selfId: string;
  initial?: Msg[];
}) {
  const auth = useAuth() as any;
  const isReady = !!auth?.isAuthed;
  const meId = (auth?.user?.id as string | undefined) ?? selfId;
  if (!isReady || !meId) return <div className="p-4 text-sm opacity-70">Načítám…</div>;
  const [messages, setMessages] = useState<Msg[]>(initial);
  const [text, setText] = useState("");
  const [ttlSeconds, setTtlSeconds] = useState<number>(0);
  const [openTTL, setOpenTTL] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const idsRef = useRef<Set<string>>(new Set(initial.map((m) => m.id)));
  const noncesSentRef = useRef<Set<string>>(new Set());
  const markReadInflight = useRef(false);
  const [replyTo, setReplyTo] = useState<any | null>(null);

  async function markRead(upToId?: string) {
    if (!threadId || markReadInflight.current) return;
    markReadInflight.current = true;
    try {
      await fetch('/api/messages/read', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(upToId ? { threadId, upToMessageId: upToId } : { threadId }),
      }).catch(() => {});
    } finally {
      markReadInflight.current = false;
    }
  }

  // Načti perzistentní DM zprávy a TTL
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [rMsgs, rTtl] = await Promise.all([
          fetch(`/api/messages?threadId=${encodeURIComponent(threadId)}`, { cache: "no-store" }).then((r) => r.json()),
          fetch(`/api/dm/${peerId}/settings`, { cache: "no-store" }).then((r) => r.json()),
        ]);
        if (!active) return;
        const loaded: Msg[] = (rMsgs?.items ?? rMsgs?.messages ?? []).map((m: any) => ({
          id: m.id,
          authorId: m.authorId ?? m.senderId,
          text: m.text,
          createdAt: m.createdAt,
          expiresAt: m.expiresAt ?? null,
          receipts: Array.isArray(m.receipts) ? m.receipts : [],
          parent: m.parent ?? null,
          reactions: Array.isArray(m.reactions) ? m.reactions : [],
        }));
        setMessages(loaded);
        idsRef.current = new Set(loaded.map((m) => m.id));
        // označ jako přečtené po načtení (až po poslední zprávu)
        const lastId = loaded.length ? loaded[loaded.length - 1].id : undefined;
        if (lastId) markRead(lastId);
        setTtlSeconds(Number(rTtl?.ttlSeconds ?? rTtl?.messageTtlSeconds ?? 0) || 0);
      } catch (e) {
        // ignore
      }
    })();
    return () => {
      active = false;
    };
  }, [peerId, threadId]);

  // připojení do roomky a příjem zpráv + TTL update
  useEffect(() => {
    let active = true;
    const threadRoom = `dm:${threadId}`;

    const handleConnect = () => {
      try { socket.emit("join", threadRoom); } catch {}
    };
    const handleReconnect = async (attempt?: number) => {
      try {
        // re-join room and refresh messages to reconcile state after reconnect
        socket.emit("join", threadRoom);
        // quick refresh to pick up missed messages/receipts
        const r = await fetch(`/api/messages?threadId=${encodeURIComponent(threadId)}`, { cache: 'no-store' }).catch(() => null as any);
        if (!r || !r.ok) return;
        const j = await r.json();
        const items: any[] = j?.items ?? [];
        const loaded: Msg[] = items.map((m: any) => ({ id: m.id, authorId: m.authorId, text: m.text, createdAt: m.createdAt, expiresAt: m.expiresAt ?? null, receipts: Array.isArray(m.receipts) ? m.receipts : [], parent: m.parent ?? null, reactions: Array.isArray(m.reactions) ? m.reactions : [] }));
        setMessages((prev) => {
          // merge server-loaded with optimistic messages preserved by nonce
          const byId = new Map<string, Msg>();
          for (const s of loaded) byId.set(s.id, s);
          const preserved = prev.filter(p => (p as any).nonce && !byId.has(p.id));
          const merged = [...loaded, ...preserved].sort((a,b)=> new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
          idsRef.current = new Set(merged.map(m=>m.id));
          return merged;
        });
      } catch {}
    };
    const onNew = (evt: any) => {
      const msg = evt?.message ?? evt;
      const evtThread = evt?.threadId;
      try { console.log("[chat] onNew", { id: msg?.id, nonce: msg?.nonce, authorId: msg?.authorId, text: msg?.text, createdAt: msg?.createdAt, evtThread }); } catch {}
      if (!msg || (evtThread && evtThread !== threadId)) return;
      if (msg.nonce && noncesSentRef.current.has(msg.nonce)) {
        // Místo ignorace: slouč aktuální optimistickou zprávu s plnými daty ze serveru
        setMessages((xs) => xs.map(m => {
          if ((m as any).nonce !== msg.nonce) return m;
          const merged: any = {
            ...m,
            id: msg.id ?? m.id,
            authorId: (msg as any).authorId ?? m.authorId,
            text: (msg as any).text ?? m.text,
            createdAt: (msg as any).createdAt ?? m.createdAt,
            expiresAt: (msg as any).expiresAt ?? m.expiresAt ?? null,
            parent: (msg as any).parent ?? m.parent ?? null,
            reactions: Array.isArray((msg as any).reactions) ? (msg as any).reactions : (Array.isArray((m as any).reactions) ? (m as any).reactions : []),
            receipts: Array.isArray((msg as any).receipts) ? (msg as any).receipts : (Array.isArray((m as any).receipts) ? (m as any).receipts : []),
          };
          return merged;
        }));
        idsRef.current.add(String(msg.id));
        noncesSentRef.current.delete(msg.nonce);
        return;
      }
      setMessages((xs) => {
        // Pokud už zprávu známe dle id, zkus ji obohatit o chybějící data (parent/reactions/receipts)
        if (idsRef.current.has(msg.id)) {
          return xs.map(m => {
            if (m.id !== msg.id) return m;
            const merged: any = {
              ...m,
              authorId: (msg as any).authorId ?? m.authorId,
              text: (msg as any).text ?? m.text,
              createdAt: (msg as any).createdAt ?? m.createdAt,
              expiresAt: (msg as any).expiresAt ?? m.expiresAt ?? null,
              parent: (msg as any).parent ?? (m as any).parent ?? null,
              reactions: Array.isArray((msg as any).reactions) ? (msg as any).reactions : (Array.isArray((m as any).reactions) ? (m as any).reactions : []),
              receipts: Array.isArray((msg as any).receipts) ? (msg as any).receipts : (Array.isArray((m as any).receipts) ? (m as any).receipts : []),
            };
            return merged;
          });
        }
        // soft dedupe: stejné (autor+text) v krátkém okně 2s proti poslední přijaté zprávě
        const last = xs.length > 0 ? xs[xs.length - 1] : null;
        if (last && last.authorId === msg.authorId && last.text === msg.text) {
          const t1 = typeof last.createdAt === 'number' ? last.createdAt : new Date(last.createdAt).getTime();
          const t2 = typeof msg.createdAt === 'number' ? msg.createdAt : new Date(msg.createdAt as any).getTime();
          if (Math.abs(t2 - t1) <= 2000) {
            try { console.log("[chat] onNew filtered: soft dedupe", { t1, t2 }); } catch {}
            return xs;
          }
        }
        const now = Date.now();
        // keep server-provided authorId; if missing, leave undefined (aligns as peer/left)
        const authorId = (msg as any).authorId;
        idsRef.current.add(msg.id);
        // připoj zprávu a hned odfiltruj expirované, aby UI působilo svižně
        const next = [...xs, { ...msg, authorId } as any];
        const filtered = next.filter(m => !m.expiresAt || new Date(m.expiresAt).getTime() > now);
        // po přidání nové zprávy, pokud není ode mne, označ read až po poslední
        const lastId = filtered.length ? filtered[filtered.length - 1].id : undefined;
        if (lastId && authorId && authorId !== meId) setTimeout(() => markRead(lastId), 50);
        return filtered;
      });
    };
  const onTTL = (seconds: number | null) => setTtlSeconds(Number(seconds ?? 0) || 0);
    const onRead = async (evt: any) => {
      try {
        if (!evt || evt.threadId !== threadId) return;
        // po READ eventu krátce načti zprávy, aby se propsaly receipts
        const r = await fetch(`/api/messages?threadId=${encodeURIComponent(threadId)}`, { cache: 'no-store' }).catch(() => null as any)
        if (!r || !r.ok) return;
        const j = await r.json();
        const items: any[] = j?.items ?? [];
  setMessages((_) => items.map((m: any) => ({ id: m.id, authorId: m.authorId, text: m.text, createdAt: m.createdAt, expiresAt: m.expiresAt ?? null, receipts: Array.isArray(m.receipts) ? m.receipts : [], parent: m.parent ?? null, reactions: Array.isArray(m.reactions) ? m.reactions : [] })));
        idsRef.current = new Set(items.map((m: any) => m.id));
      } catch {}
    }
    const onDelivered = (evt: any) => {
      try {
        if (!evt || evt.threadId !== threadId) return;
        const ids: string[] = Array.isArray(evt.messageIds) ? evt.messageIds : [];
        const at = evt?.at ? new Date(evt.at) : new Date();
        setMessages((xs) => xs.map(m => {
          if (!ids.includes(m.id)) return m;
          const rs = Array.isArray(m.receipts) ? [...m.receipts] : [];
          // pokud už máme READ, nesahejme; pokud nemáme DELIVERED pro mě, přidej ho
          const hasRead = rs.some(r => r.status === 'READ');
          const hasDelivered = rs.some(r => r.status === 'DELIVERED');
          if (!hasRead && !hasDelivered) rs.push({ userId: selfId, status: 'DELIVERED', at });
          return { ...m, receipts: rs } as any;
        }));
      } catch {}
    };

    (async () => {
      try {
        await fetch("/api/socket").catch(() => {});
        if (!active) return;
  if (!socket.connected) socket.connect();
  socket.on("connect", handleConnect);
  socket.on("reconnect", handleReconnect as any);
        socket.on("message:new", onNew);
        socket.on("ttl:update", onTTL);
        socket.on("message:read", onRead);
        socket.on("message:delivered", onDelivered);
        socket.on("message:edit", (evt:any) => {
          if (!evt || evt.threadId !== threadId) return;
          setMessages(xs => xs.map(m => m.id === evt.id ? { ...m, text: evt.content, editedAt: evt.editedAt } as any : m));
        });
        socket.on("message:delete", (evt:any) => {
          if (!evt || evt.threadId !== threadId) return;
          setMessages(xs => xs.filter(m => m.id !== evt.id));
        });
        socket.on("message:react", (evt:any) => {
          if (!evt || evt.threadId !== threadId) return;
          const { messageId, emoji, by, on } = evt;
          setMessages(xs => xs.map(m => {
            if (m.id !== messageId) return m;
            const rs = Array.isArray((m as any).reactions) ? [...(m as any).reactions] : [];
            const idx = rs.findIndex((r: any) => r.emoji === emoji && r.userId === by);
            if (on) { if (idx === -1) rs.push({ emoji, userId: by }); }
            else { if (idx !== -1) rs.splice(idx, 1); }
            return { ...(m as any), reactions: rs };
          }));
        });
        if (socket.connected) handleConnect();
      } catch {}
    })();

    return () => {
      active = false;
      try { if (socket.connected) socket.emit("leave", threadRoom); } catch {}
      socket.off("reconnect", handleReconnect as any);
      socket.off("message:new", onNew);
      socket.off("ttl:update", onTTL);
      socket.off("message:read", onRead);
      socket.off("message:delivered", onDelivered);
      socket.off("message:edit");
      socket.off("message:delete");
      socket.off("message:react");
      socket.off("connect", handleConnect);
    };
  }, [threadId, selfId, peerId]);

  // auto-scroll
  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [messages.length]);

  // Lokální úklid expirovaných zpráv každých 5s
  useEffect(() => {
    const iv = setInterval(() => {
      const now = Date.now();
      setMessages((xs) => xs.filter((m) => !m.expiresAt || new Date(m.expiresAt).getTime() > now));
    }, 1000);
    return () => clearInterval(iv);
  }, []);

  // Záložní polling pro případ, že socket nedorazí
  useEffect(() => {
    let stop = false;
    const iv = setInterval(async () => {
      try {
        if (!threadId) return;
        const r = await fetch(`/api/messages?threadId=${encodeURIComponent(threadId)}`, { cache: 'no-store' });
        if (!r.ok) return;
        const j = await r.json();
        const items: any[] = j?.items ?? [];
        if (!Array.isArray(items) || items.length === 0) return;
        const newOnes: Msg[] = [];
        for (const m of items) {
          if (!idsRef.current.has(m.id)) {
            idsRef.current.add(m.id);
            newOnes.push({ id: m.id, authorId: m.authorId, text: m.text, createdAt: m.createdAt, expiresAt: m.expiresAt ?? null, receipts: Array.isArray(m.receipts) ? m.receipts : [], parent: m.parent ?? null, reactions: Array.isArray(m.reactions) ? m.reactions : [] });
          }
        }
        if (newOnes.length > 0) {
          setMessages((xs) => {
            const merged = [...xs, ...newOnes];
            return merged.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
          });
        }
      } catch {}
    }, 3000);
    return () => { stop = true; clearInterval(iv); };
  }, [threadId]);

  // Okamžitý refresh po získání threadId a při reconnectu
  useEffect(() => {
    if (!threadId) return;
    (async () => {
      try {
        const r = await fetch(`/api/messages?threadId=${encodeURIComponent(threadId)}`, { cache: 'no-store' });
        if (!r.ok) return;
  const j = await r.json();
        const items: any[] = j?.items ?? [];
  const loaded: Msg[] = items.map((m: any) => ({ id: m.id, authorId: m.authorId, text: m.text, createdAt: m.createdAt, expiresAt: m.expiresAt ?? null, receipts: Array.isArray(m.receipts) ? m.receipts : [], parent: m.parent ?? null, reactions: Array.isArray(m.reactions) ? m.reactions : [] }));
        setMessages(loaded);
        idsRef.current = new Set(loaded.map(m => m.id));
        const lastId = loaded.length ? loaded[loaded.length - 1].id : undefined;
        if (lastId) markRead(lastId);
      } catch {}
    })();
  }, [threadId]);

  async function send() {
    const trimmed = text.trim();
    if (!trimmed) return;
    const nonce = crypto.randomUUID();
    try { console.log("[chat] send:start", { threadId, peerId, nonce, text: trimmed, ttlSeconds }); } catch {}
    const optimistic: Msg = {
      id: crypto.randomUUID(),
      authorId: selfId,
      text: trimmed,
      createdAt: Date.now(),
      expiresAt: ttlSeconds > 0 ? new Date(Date.now() + ttlSeconds * 1000).toISOString() : null,
      nonce,
    };
    idsRef.current.add(optimistic.id);
    setMessages((xs) => [...xs, optimistic]);
    setText("");
    noncesSentRef.current.add(nonce);
    // 1) persist přes API, získáme finální ID a časy
    try {
      const res = await fetch('/api/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ toUserId: peerId, content: trimmed, expiresInSec: ttlSeconds, nonce, parentId: replyTo?.id ?? undefined }),
      });
      if (res.ok) {
        const j = await res.json();
        const srv = j?.message as any;
        if (srv?.nonce === nonce) {
          setMessages((xs) => xs.map(m => {
            if ((m as any).nonce !== nonce) return m;
            const merged: any = {
              ...m,
              id: srv.id ?? m.id,
              authorId: (srv as any).authorId ?? m.authorId,
              createdAt: srv.createdAt ?? m.createdAt,
              expiresAt: (srv.expiresAt ?? m.expiresAt) ?? null,
              parent: (srv as any).parent ?? (m as any).parent ?? null,
              reactions: Array.isArray((srv as any).reactions) ? (srv as any).reactions : (Array.isArray((m as any).reactions) ? (m as any).reactions : []),
              receipts: Array.isArray((srv as any).receipts) ? (srv as any).receipts : (Array.isArray((m as any).receipts) ? (m as any).receipts : []),
            };
            return merged;
          }));
          idsRef.current.add(String(srv.id));
          try { console.log("[chat] send:persisted", { id: srv.id, createdAt: srv.createdAt, nonce }); } catch {}
        }
        // clear reply target after successful send
        setReplyTo(null);
        // 2) teprve teď emitni socket s finálními daty (server je případně upraví)
        const payload = {
          id: srv?.id,
          text: (srv?.text ?? trimmed),
          nonce,
          createdAt: srv?.createdAt,
          expiresAt: srv?.expiresAt ?? null,
          authorId: srv?.authorId ?? selfId,
          parent: srv?.parent ?? (replyTo ? { id: replyTo.id, text: replyTo.text ?? replyTo.content, authorId: replyTo.authorId } : undefined),
          reactions: Array.isArray(srv?.reactions) ? srv.reactions : [],
          receipts: Array.isArray(srv?.receipts) ? srv.receipts : [],
        } as any;
        try { console.log("[chat] send:emit", { room: `dm:${threadId}`, ...payload }); } catch {}
        socket.emit("message:send", `dm:${threadId}`, payload);
      }
    } catch {}
  }

  function onKey(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  }

  const ttlLabel = useMemo(() => {
    const p = TTL_PRESETS.find((x) => x.value === ttlSeconds);
    if (p) return p.label;
    if (!ttlSeconds) return "Vypnuto";
    if (ttlSeconds < 60) return `${ttlSeconds} s`;
    if (ttlSeconds < 3600) return `${Math.round(ttlSeconds / 60)} min`;
    const hrs = Math.round(ttlSeconds / 3600);
    return `${hrs} h`;
  }, [ttlSeconds]);

  async function changeTTL(v: number) {
    setOpenTTL(false);
    setTtlSeconds(v);
    try {
      await fetch(`/api/dm/${peerId}/settings`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messageTtlSeconds: v }),
      });
  socket.emit("ttl:broadcast", `dm:${threadId}`, v || null);
    } catch {
      // ignore
    }
  }

  return (
    <div className="chat-screen rounded-none sm:rounded-2xl border border-white/10 bg-white/5">
      {/* Header s TTL */}
      <div className="flex items-center justify-between px-4 py-2 border-b border-white/10">
        <div className="text-sm opacity-70">Samodestrukce: <span className="text-white">{ttlLabel}</span></div>
        <div className="relative">
          <button onClick={() => setOpenTTL((v) => !v)} className="rounded-xl border border-white/10 bg-white/10 px-3 py-1.5 text-sm hover:bg-white/15">
            TTL
          </button>
          {openTTL && (
            <div className="absolute right-0 mt-2 w-44 rounded-2xl border border-white/10 bg-black/80 backdrop-blur p-1 z-10">
              {TTL_PRESETS.map((p) => (
                <button key={p.value} onClick={() => changeTTL(p.value)}
                  className={`w-full text-left px-3 py-2 rounded-xl text-sm hover:bg-white/10 ${p.value===ttlSeconds ? "bg-white/10" : ""}`}>
                  {p.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

  <div ref={listRef} className="chat-scroll p-4">
        {messages.length === 0 && (
          <div className="text-sm opacity-60 text-center mt-6">Žádné zprávy. Napiš první…</div>
        )}
        <div className="flex flex-col gap-2">
          {messages.map((m) => (
            <div key={m.id} className={m.authorId === meId ? "self-end" : "self-start"}>
              <Bubble m={m as any} meId={meId}
                onReply={(msg)=> setReplyTo(msg)}
                onEdit={async (id, content) => {
                  // optimistic update
                  setMessages(xs => xs.map(mm => mm.id === id ? { ...mm, text: content, editedAt: new Date().toISOString() as any } : mm));
                  const r = await fetch(`/api/messages/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ content }) });
                  if (r.ok) {
                    try { socket.emit('message:edit', `dm:${threadId}`, { id, content }); } catch {}
                  }
                }}
                onDelete={async (id) => {
                  // optimistic remove
                  setMessages(xs => xs.filter(mm => mm.id !== id));
                  const r = await fetch(`/api/messages/${id}`, { method: 'DELETE' });
                  if (r.ok) {
                    try { socket.emit('message:delete', `dm:${threadId}`, { id }); } catch {}
                  }
                }}
                onReact={async (id, emoji) => {
                  // optimistic toggle reaction for me
                  setMessages(xs => xs.map(mm => {
                    if (mm.id !== id) return mm;
                    const rs = Array.isArray((mm as any).reactions) ? [...(mm as any).reactions] : [];
                    const idx = rs.findIndex((r: any) => r.emoji === emoji && r.userId === meId);
                    if (idx === -1) rs.push({ emoji, userId: meId } as any); else rs.splice(idx, 1);
                    return { ...(mm as any), reactions: rs };
                  }));
                  const r = await fetch(`/api/messages/react`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ messageId: id, emoji }) });
                  if (r.ok) {
                    try { socket.emit('message:react', `dm:${threadId}`, { messageId: id, emoji, by: meId, on: true }); } catch {}
                  }
                }}
              />
            </div>
          ))}
        </div>
      </div>

  <div className="chat-input border-t border-white/10 p-3 flex items-end gap-2">
        {replyTo && (
          <div className="px-3 pt-2 text-[11px] opacity-70 flex items-center gap-2">
            <span>↩︎</span>
            <span className="truncate">{(replyTo as any)?.text ?? (replyTo as any)?.content}</span>
            <button className="ml-auto text-xs" onClick={()=>setReplyTo(null)}>Zrušit</button>
          </div>
        )}
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={onKey}
          rows={1}
          placeholder="Napiš zprávu…"
          className="flex-1 rounded-xl bg-white/5 border border-white/10 px-3 py-2 resize-none min-h-[44px] max-h-[40vh] overflow-auto"
        />
        <button
          onClick={send}
          className="h-11 rounded-xl bg-[#E7006F] text-black font-medium hover:brightness-110 px-4 py-2 text-sm"
        >
          Poslat
        </button>
      </div>
    </div>
  );
}
