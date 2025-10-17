"use client";

import useSWR from "swr";
import Link from "next/link";
import { useEffect } from "react";
import { socket } from "@/lib/socket";
import ProfileEditorModal from "@/components/profile/ProfileEditorModal";

// SWR fetcher – na clientu OK, žádný cache vynucen
const fetcher = (u: string) =>
  fetch(u, { cache: "no-store" }).then((r) => {
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return r.json();
  });

export default function ClientChatHome() {
  const { data, mutate } = useSWR("/api/conversations", fetcher, {
    keepPreviousData: true,
    revalidateOnFocus: true,
    revalidateOnReconnect: true,
  });

  const items = data?.items ?? [];

  useEffect(() => {
    // init socket endpoint (server inicializace)
    void fetch("/api/socket/"); // ← důležitý trailing slash

    if (!socket.connected) {
      socket.connect();
    }

    const onUpdate = () => mutate();
    socket.on("conversations:update", onUpdate);

    // správný cleanup (musí být return z hooku, ne z IIFE)
    return () => {
      socket.off("conversations:update", onUpdate);
    };
  }, [mutate]);

  return (
    <main className="relative mx-auto w-full max-w-screen-sm px-4 md:px-6 py-5 md:py-8">
      <header className="mb-5 md:mb-6">
        <div className="flex items-center justify-between">
          <h1 className="text-lg md:text-xl font-bold tracking-wide">INNER CIRCLE</h1>
          <span className="inline-flex h-3 w-3 rounded-full bg-pink-500/80 shadow" />
        </div>
        <p className="mt-1 text-sm opacity-70">Privátní zprávy, kruhy a rychlé akce.</p>
      </header>

      <div className="space-y-3">
        {items.length > 0 ? (
          items.map((c: any) => (
            <Link key={c.threadId} href={`/chat/${c.peer.id}`} className="block">
              <div className="w-full rounded-2xl border border-white/10 bg-white/5 backdrop-blur hover:bg-white/7.5 transition-colors px-4 py-3 md:px-5 md:py-4 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="truncate font-medium">{c.peer.label}</div>
                  <div className="truncate text-sm opacity-70">{c.last?.content ?? "—"}</div>
                </div>
                {c.unread > 0 && <span className="h-2.5 w-2.5 rounded-full bg-pink-500 inline-block" />}
              </div>
            </Link>
          ))
        ) : (
          <div className="rounded-2xl border border-white/10 bg-white/5 p-5 text-center">
            <div className="text-base font-medium">Zatím žádné chaty</div>
            <p className="mt-1 text-sm opacity-70">Použij akci „✎“ vpravo dole a založ nový DM nebo kruh.</p>
          </div>
        )}
      </div>

      <div className="h-8" />
      <ProfileEditorModal />
    </main>
  );
}