"use client";

import { useEffect, useRef, useState } from "react";

type ChatMsg = { role: "user" | "ai" | "system"; content: string };

export default function AIPage() {
  const [drawer, setDrawer] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<ChatMsg[]>([
    { role: "ai", content: "⟨∴⟩ Syndikát AI Core inicializován. Ptej se, operative." }
  ]);
  const [busy, setBusy] = useState(false);

  const feedRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);

 
  useEffect(() => {
    const el = feedRef.current;
    if (!el) return;
    // jemný “scroll to bottom”
    el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [messages]);

  async function ask() {
    const text = input.trim();
    if (!text || busy) return;


    let newMsgs: ChatMsg[] = [];
    setMessages(prev => {
      newMsgs = [...prev, { role: "user", content: text }];
      return newMsgs;
    });

    setInput("");
    setBusy(true);

    
    if (abortRef.current) abortRef.current.abort();
    const ac = new AbortController();
    abortRef.current = ac;

    try {
      
      const payload = newMsgs
        .filter(m => m.role !== "system")
        .map(m => ({ role: m.role === "ai" ? "assistant" : m.role, content: m.content }))
        .concat({ role: "user", content: text });

      const res = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: payload }),
        signal: ac.signal
      });

      const data = await res.json().catch(() => ({} as any));
      if (res.ok && data.reply) {
        setMessages(m => [...m, { role: "ai", content: String(data.reply) }]);
      } else {
        const errText = (data && (data.error || data.message)) || "AI dočasně nedostupné.";
        setMessages(m => [...m, { role: "ai", content: `⚠️ ${errText}` }]);
      }
    } catch (e: any) {
      if (e?.name === "AbortError") return; // ignoruj přerušený požadavek
      setMessages(m => [...m, { role: "ai", content: "⚠️ Síťová chyba při komunikaci s AI." }]);
    } finally {
      setBusy(false);
      abortRef.current = null;
    }
  }

  return (
    <main className="min-h-dvh text-white bg-[#0b0b0f]">
      {/* Top bar */}
      <div className="sticky top-0 z-40 h-14 border-b border-zinc-800/80 bg-black/40 backdrop-blur flex items-center px-3">
        <button
          onClick={() => setDrawer(true)}
          className="rounded-lg border border-zinc-700 px-3 py-1.5 hover:bg-zinc-800/40"
          aria-label="Menu"
        >
          ☰
        </button>
        <div className="ml-3 font-semibold">AI — Svatyně poznání</div>
      </div>

      <div className="mx-auto max-w-[520px] px-3 py-3 flex flex-col gap-3 h-[calc(100dvh-56px)]">
        {/* Panel */}
        <div className="border border-zinc-800 rounded-2xl p-4 flex-1 flex flex-col min-h-0 bg-white/5">
          {/* Feed */}
          <div ref={feedRef} className="flex-1 overflow-y-auto space-y-2 pr-1">
            {messages.map((m, i) => (
              <div key={i} className="text-sm leading-relaxed">
                <span className="opacity-60 mr-2 text-xs">
                  {m.role === "ai" ? "AI" : m.role === "user" ? "Ty" : "System"}
                </span>
                <span
                  className={
                    m.role === "ai"
                      ? "text-zinc-200"
                      : m.role === "user"
                      ? "text-zinc-300"
                      : "text-zinc-400"
                  }
                >
                  {m.content}
                </span>
              </div>
            ))}
          </div>

          {/* Composer */}
          <div className="mt-3 flex gap-2">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  ask();
                }
              }}
              placeholder="Zeptej se…"
              className="flex-1 px-3 py-2 bg-zinc-900/70 border border-zinc-700 rounded focus:outline-none focus:border-[var(--rgsgold)]"
              inputMode="text"
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
            />
            <button
              onClick={ask}
              disabled={busy || !input.trim()}
              className="px-3 py-2 rounded bg-[var(--rgsgold)] text-black hover:brightness-110 disabled:opacity-60"
            >
              {busy ? "…" : "Poslat"}
            </button>
          </div>
        </div>
      </div>

      {/* Drawer */}
      {drawer && (
        <div
          className="fixed inset-0 z-50 bg-black/50"
          onClick={() => setDrawer(false)}
          aria-hidden
        >
          <div
            className="absolute left-0 top-0 h-full w-[260px] bg-zinc-950 border-r border-zinc-800 p-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-2">
              <div className="font-semibold">Menu</div>
              <button
                onClick={() => setDrawer(false)}
                className="rounded border border-zinc-700 px-2 py-1 hover:bg-zinc-800/40"
              >
                ✕
              </button>
            </div>
            <ul className="text-sm space-y-1">
              <li className="opacity-70">Historie (soon)</li>
              <li className="opacity-70">Nastavení (soon)</li>
            </ul>
          </div>
        </div>
      )}
    </main>
  );
}

export const runtime = "nodejs";

type Msg = { role: "system" | "user" | "assistant"; content: string };

export async function POST(req: Request) {
  try {
    const { messages = [] } = (await req.json()) as { messages: Msg[] };
    const last = Array.isArray(messages) && messages.length ? messages[messages.length - 1] : null;
    const userText = last?.role === "user" ? last.content : "";

    const now = new Date().toLocaleString("cs-CZ");
    const reply = userText?.trim()
      ? `🔧 Zpracováno (${now}): ${userText}`
      : "Řekni mi přesně, co řešíme (kód, chyba, plán, časovač…).";

    return Response.json({ reply });
  } catch (e: any) {
    return Response.json({ error: e?.message || "parser error" }, { status: 400 });
  }
}

