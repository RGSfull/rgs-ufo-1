"use client";

import { useEffect, useState } from "react";
import Avatar from "@/components/ui/Avatar";
import { useRouter } from "next/navigation";

type User = {
  id: string
  email: string
  displayName: string | null
  avatarUrl?: string | null
  tag?: string | null
  createdAt: string
}

export default function ContactsPage() {
  const [q, setQ] = useState("");
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const r = useRouter();

  async function load(query = '') {
    setLoading(true)
    try {
      const res = await fetch(`/api/users${query ? `?q=${encodeURIComponent(query)}` : ''}`, {
        cache: 'no-store',
      })
      if (!res.ok) {
        console.warn('GET /api/users failed:', res.status, await res.text())
        setUsers([])
        return
      }
      const payload = (await res.json()) as { users?: User[] }
      setUsers(payload.users ?? [])
    } catch {
      setUsers([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load();
  }, []);

  function startDM(userId: string) {
    // Nový DM model: přejdeme na /chat/<peerId>, threadId se vyřeší v klientské stránce
    r.push(`/chat/${userId}`)
  }

  return (
    <div className="min-h-[100dvh] bg-gradient-to-b from-[#050404] via-[#0b090a] to-[#0d0b0c]
                  text-white flex flex-col items-center px-4 py-6">
      {/* HEADER */}
      <div className="w-full max-w-[600px] flex items-center justify-between mb-6">
        <button
          onClick={() => history.back()}
          className="px-3 py-1 rounded-lg bg-white/10 border border-white/10 hover:bg-white/15 transition"
        >
          ← Zpět
        </button>
        <h1 className="text-xl font-semibold tracking-wider text-[#E7006F]">Kontakty</h1>
      </div>

      {/* SEARCH BAR */}
      <div className="w-full max-w-[600px] flex items-center gap-2 mb-6">
        <input
          type="text"
          placeholder="Hledej jméno nebo e-mail…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") load(q);
          }}
          className="flex-1 bg-white/[0.04] border border-white/15 rounded-xl px-4 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-[#E7006F]/70 placeholder:text-white/40"
        />
        <button
          className="px-4 py-2 rounded-xl bg-[#E7006F] text-black font-semibold tracking-wide shadow-[0_0_10px_rgba(231,0,111,0.25)] hover:brightness-110 active:scale-[0.97] transition-transform"
          onClick={() => load(q)}
        >
          Hledat
        </button>
      </div>

      {/* CONTACT LIST */}
      <div className="w-full max-w-[600px] space-y-3">
        {loading ? (
          <p className="text-zinc-400">Načítám…</p>
        ) : users.length === 0 ? (
          <p className="text-zinc-400">Nikdo nenalezen.</p>
        ) : (
          users.map((u) => (
            <div
              key={u.id}
              className="flex items-center justify-between bg-white/[0.03] border border-white/15 rounded-xl p-4 backdrop-blur-sm"
            >
              <div className="flex items-center gap-3 min-w-0">
                <Avatar src={(u as any).avatarUrl || undefined} fallback={u.displayName ?? u.email.split("@")[0]} size={44} />
                <div className="min-w-0">
                  <div className="font-semibold text-base truncate">{u.displayName ?? u.email.split("@")[0]}</div>
                  <div className="text-sm opacity-70 truncate">{u.email}{(u as any).tag ? ` · @${(u as any).tag}` : ""}</div>
                </div>
              </div>
              <button
                className="px-4 py-1.5 rounded-xl bg-[#E7006F] text-black font-medium shadow-[0_0_10px_rgba(231,0,111,.25)]"
                onClick={() => startDM(u.id)}
              >
                Začít chat
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}