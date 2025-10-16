"use client";

import { useEffect, useState } from "react";

type FeedItem = { id: string; text: string; time: string };
const CHANNELS = ["#core", "#drops", "#noir"] as const;
type Channel = (typeof CHANNELS)[number];
type FeedUpdatedEvent = CustomEvent<{ channel?: Channel }>;

function hhmm(d = new Date()) {
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

function readFeed(channel: Channel): FeedItem[] {
  try {
    const raw = localStorage.getItem(`rgs-feed-${channel}`);
    const arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}
function writeFeed(channel: Channel, items: FeedItem[]) {
  try {
    localStorage.setItem(`rgs-feed-${channel}`, JSON.stringify(items));
    window.dispatchEvent(new CustomEvent("rgs-feed-updated", { detail: { channel } }));
  } catch {}
}

export default function GroupPage() {
  const [channel, setChannel] = useState<Channel>("#core");
  const [feeds, setFeeds] = useState<Record<Channel, FeedItem[]>>({
    "#core": [],
    "#drops": [],
    "#noir": [],
  });
  const [draft, setDraft] = useState("");
  const shareCommand = `TOOL: shareToChannel("text", "${channel}")`;
  const sharePlaceholder = 'TOOL: shareToChannel("text", "{channel}")';

  const refresh = (c?: Channel) => {
    const cs = c ? [c] : CHANNELS;
    setFeeds((prev) => {
      const next = { ...prev };
      cs.forEach((ch) => (next[ch] = readFeed(ch)));
      return next;
    });
  };

  useEffect(() => {
    // init load
    refresh();
    // localStorage change from other tabs/windows
    const onStorage = (e: StorageEvent) => {
      if (!e.key) return;
      for (const ch of CHANNELS) {
        if (e.key === `rgs-feed-${ch}`) refresh(ch);
      }
    };
    window.addEventListener("storage", onStorage);
    // custom event from AI Room
    const onFeed = (event: Event) => {
      const ch = (event as FeedUpdatedEvent).detail?.channel;
      if (!ch || !CHANNELS.includes(ch)) return;
      refresh(ch);
    };
    window.addEventListener("rgs-feed-updated", onFeed);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("rgs-feed-updated", onFeed);
    };
  }, []);

  const addManual = () => {
    if (!draft.trim()) return;
    const arr = readFeed(channel);
    arr.unshift({ id: String(Date.now()), time: hhmm(), text: draft.trim() });
    writeFeed(channel, arr);
    setDraft("");
    refresh(channel);
  };

  const nuke = () => {
    writeFeed(channel, []);
    refresh(channel);
  };

  const lock = () => {
    // jen mock – reálně bys tady volal backend a měnil práva/roli
    alert(`Channel ${channel} locked (mock).`);
  };

  return (
    <section className="p-4">
      <h1 className="text-lg font-semibold mb-3">Skupiny • Kanály</h1>

      <div className="flex gap-2">
        {CHANNELS.map((ch) => (
          <button
            key={ch}
            onClick={() => setChannel(ch)}
            className={`px-3 py-1 rounded-lg border ${channel===ch ? "bg-white/10 border-white/10" : "bg-white/5 border-white/10"}`}
          >
            {ch}
          </button>
        ))}
        <div className="ml-auto flex gap-2">
          <button onClick={lock} className="px-2 py-1 text-xs rounded bg-white/10 border border-white/10">Lock</button>
          <button onClick={nuke} className="px-2 py-1 text-xs rounded bg-rose-500/30 border border-rose-200/20">Nuke</button>
        </div>
      </div>

      <div className="mt-3 grid lg:grid-cols-3 gap-3">
        {/* Feed */}
        <div className="lg:col-span-2 space-y-2">
          <div className="px-3 py-2 rounded border border-white/10 bg-white/5 flex items-center gap-2">
            <input
              value={draft}
              onChange={(e)=>setDraft(e.target.value)}
              placeholder={`Přidat zprávu do ${channel}…`}
              className="flex-1 bg-transparent outline-none text-sm"
            />
            <button onClick={addManual} className="px-3 py-1 text-xs rounded bg-gradient-to-r from-pink-500/60 to-violet-500/60 border border-white/10 hover:from-pink-500/70 hover:to-violet-500/70">
              Přidat
            </button>
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/5 p-3 h-[55vh] overflow-auto">
            {feeds[channel].length === 0 ? (
              <div className="text-sm opacity-70">
                Zatím nic. Zkus AI Room → <code>{shareCommand}</code>
              </div>
            ) : (
              feeds[channel].map((f) => (
                <div key={f.id} className="px-3 py-2 rounded border border-white/10 bg-white/10 mb-2">
                  <div className="text-[10px] opacity-60 mb-1">{f.time}</div>
                  <div className="text-sm whitespace-pre-wrap">{f.text}</div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Widget – pár tipů/odkazů */}
        <aside className="space-y-2">
          <div className="p-3 rounded-2xl border border-white/10 bg-white/5">
            <div className="text-sm font-semibold mb-1">Widget: Tipy</div>
            <ul className="text-xs opacity-80 list-disc pl-5 space-y-1">
              <li>V AI napiš: <code>/analyse</code></li>
              <li>Vrať <code>{sharePlaceholder}</code></li>
              <li>Otevři <code>/shop</code> a přidej něco do košíku</li>
            </ul>
          </div>
        </aside>
      </div>
    </section>
  );
}