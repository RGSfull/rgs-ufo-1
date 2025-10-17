"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";

type ArchiveMsg = {
  id: string;
  originalId: string | null;
  roomId: string;
  authorId: string;
  text: string;
  createdAt: string;
  archivedAt: string;
  archivedBy: string;
  note?: string | null;
};

type ApiResp = {
  ok: boolean;
  items: ArchiveMsg[];
  nextCursor: string | null;
  error?: string;
};

function toCSV(rows: ArchiveMsg[]) {
  const esc = (s: any) =>
    `"${String(s ?? "").replaceAll('"', '""').replaceAll("\n", "\\n")}"`;
  const header = [
    "id",
    "originalId",
    "roomId",
    "authorId",
    "text",
    "createdAt",
    "archivedAt",
    "archivedBy",
    "note",
  ].join(",");
  const lines = rows.map((r) =>
    [
      r.id,
      r.originalId ?? "",
      r.roomId,
      r.authorId,
      r.text,
      r.createdAt,
      r.archivedAt,
      r.archivedBy,
      r.note ?? "",
    ]
      .map(esc)
      .join(",")
  );
  return [header, ...lines].join("\r\n");
}

function downloadBlob(name: string, content: string, mime = "text/csv;charset=utf-8") {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export default function AdminArchiveClient() {
  const [roomId, setRoomId] = useState("");
  const [limit, setLimit] = useState(200);
  const [items, setItems] = useState<ArchiveMsg[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [cursorStack, setCursorStack] = useState<string[]>([]); // pro "Zpět"
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // klientský datumový filtr (API ho teď nepotřebuje, ale je praktický)
  const [from, setFrom] = useState<string>(""); // ISO date (YYYY-MM-DD)
  const [to, setTo] = useState<string>("");

  const filtered = useMemo(() => {
    if (!from && !to) return items;
    const fromTs = from ? new Date(from).getTime() : -Infinity;
    const toTs = to ? new Date(to).getTime() + 24 * 3600 * 1000 - 1 : Infinity;
    return items.filter((m) => {
      const ts = new Date(m.createdAt).getTime();
      return ts >= fromTs && ts <= toTs;
    });
  }, [items, from, to]);

  const canPrev = cursorStack.length > 0;
  const canNext = !!nextCursor;

  const fetchPage = useCallback(
    async (opts?: { cursor?: string | null; pushHistory?: boolean }) => {
      setError(null);
      if (!roomId.trim()) {
        setItems([]);
        setNextCursor(null);
        return;
      }
      setLoading(true);
      try {
        const params = new URLSearchParams();
        params.set("limit", String(limit));
        if (opts?.cursor) params.set("cursor", opts.cursor);

        const res = await fetch(`/api/admin/archive/${encodeURIComponent(roomId)}?` + params.toString(), {
          method: "GET",
        });
        if (!res.ok) {
          const txt = await res.text();
          throw new Error(`${res.status}: ${txt}`);
        }
        const data = (await res.json()) as ApiResp;

        if (!data.ok) throw new Error(data.error || "Unknown error");

        // správa stacku pro "Zpět"
        if (opts?.pushHistory && items.length > 0) {
          const prevCursor = items[0]?.id ?? null; // pro jednoduchost si pamatujeme první id stránky
          if (prevCursor) setCursorStack((st) => [...st, prevCursor]);
        }

        setItems(data.items);
        setNextCursor(data.nextCursor);
      } catch (e: any) {
        setError(e.message ?? String(e));
      } finally {
        setLoading(false);
      }
    },
    [roomId, limit, items]
  );

  // Na enter načti první stránku
  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setCursorStack([]);
    fetchPage({ cursor: null, pushHistory: false });
  };

  const onNext = () => {
    if (!nextCursor) return;
    fetchPage({ cursor: nextCursor, pushHistory: true });
  };

  const onPrev = async () => {
    if (!canPrev) return;
    const hist = [...cursorStack];
    hist.pop();
    setCursorStack(hist);
    await fetchPage({ cursor: null, pushHistory: false });
  };

  // CSV export – bere aktuální zobrazenou stránku (po filtrování):
  const onExportCSV = () => {
    if (filtered.length === 0) return;
    const csv = toCSV(filtered);
    downloadBlob(`archive_${roomId}_${new Date().toISOString().slice(0,19).replace(/[:T]/g,"-")}.csv`, csv);
  };

  // UX: auto-focus na roomId input
  const roomInputRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    roomInputRef.current?.focus();
  }, []);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-wide">Admin · Archiv konverzací</h1>
          <p className="text-sm opacity-70">
            Jen pro <span className="text-pink-400 font-medium">superowner</span>. Čtení je auditováno.
          </p>
        </div>
        <Link
          href="/chat"
          className="rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 px-4 py-2 text-sm"
        >
          Zpět do chatu
        </Link>
      </div>

      {/* Filtry / Form */}
      <form onSubmit={onSubmit} className="rounded-2xl border border-white/10 bg-white/5 p-4 md:p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="flex flex-col">
            <label className="text-xs uppercase tracking-wider opacity-70 mb-1">Room ID</label>
            <input
              ref={roomInputRef}
              value={roomId}
              onChange={(e) => setRoomId(e.target.value)}
              placeholder="dm:userA:userB nebo groupId"
              className="rounded-xl bg-black/30 border border-white/10 px-3 py-2"
            />
          </div>

          <div className="flex flex-col">
            <label className="text-xs uppercase tracking-wider opacity-70 mb-1">Limit</label>
            <input
              type="number"
              min={1}
              max={1000}
              value={limit}
              onChange={(e) => setLimit(Math.max(1, Math.min(1000, Number(e.target.value) || 1)))}
              className="rounded-xl bg-black/30 border border-white/10 px-3 py-2"
            />
          </div>

          <div className="flex items-end gap-2">
            <button
              type="submit"
              className="flex-1 rounded-xl bg-pink-600/90 hover:bg-pink-600 px-4 py-2 text-sm"
              disabled={loading || !roomId.trim()}
            >
              Načíst archiv
            </button>
            <button
              type="button"
              className="rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 px-4 py-2 text-sm"
              onClick={() => {
                setItems([]);
                setNextCursor(null);
                setCursorStack([]);
              }}
            >
              Vyčistit
            </button>
          </div>
        </div>

        {/* Klientské datumové filtrování */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="flex flex-col">
            <label className="text-xs uppercase tracking-wider opacity-70 mb-1">Od (lokální filtr)</label>
            <input
              type="date"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
              className="rounded-xl bg-black/30 border border-white/10 px-3 py-2"
            />
          </div>
          <div className="flex flex-col">
            <label className="text-xs uppercase tracking-wider opacity-70 mb-1">Do (lokální filtr)</label>
            <input
              type="date"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              className="rounded-xl bg-black/30 border border-white/10 px-3 py-2"
            />
          </div>
          <div className="flex items-end">
            <button
              type="button"
              onClick={onExportCSV}
              className="w-full rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 px-4 py-2 text-sm"
              disabled={filtered.length === 0}
              title={filtered.length ? "Export aktuálně zobrazených řádků" : "Nic k exportu"}
            >
              Export CSV ({filtered.length})
            </button>
          </div>
        </div>
      </form>

      {/* Stav / chyby */}
      {error && (
        <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-3 text-sm">
          <div className="font-medium mb-1">Chyba</div>
          <div className="opacity-80">{error}</div>
          {/401|Unauthorized/.test(error) && (
            <div className="mt-1 opacity-70">Přihlas se prosím jako superowner.</div>
          )}
          {/403|Forbidden/.test(error) && (
            <div className="mt-1 opacity-70">Tento endpoint je jen pro superowner.</div>
          )}
        </div>
      )}

      {/* Toolbar stránkování */}
      <div className="flex items-center justify-between">
        <div className="text-sm opacity-70">
          {items.length > 0
            ? <>Zobrazeno: <span className="text-white">{filtered.length}</span> / {items.length} na stránce</>
            : "Žádná data"}
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={onPrev}
            disabled={!canPrev || loading}
            className="rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 disabled:opacity-40 px-4 py-2 text-sm"
          >
            ← Zpět
          </button>
          <button
            onClick={onNext}
            disabled={!canNext || loading}
            className="rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 disabled:opacity-40 px-4 py-2 text-sm"
          >
            Další →
          </button>
        </div>
      </div>

      {/* Tabulka */}
      <div className="rounded-2xl border border-white/10 bg-white/5 overflow-auto">
        <table className="w-full text-sm">
          <thead className="bg-black/30 sticky top-0">
            <tr className="[&>th]:px-3 [&>th]:py-2 text-left">
              <th>ID</th>
              <th>Original</th>
              <th>Author</th>
              <th>Text</th>
              <th>Created</th>
              <th>Archived</th>
              <th>By</th>
            </tr>
          </thead>
          <tbody className="[&>tr:nth-child(odd)]:bg-white/0 [&>tr:nth-child(even)]:bg-white/5">
            {loading ? (
              <tr>
                <td colSpan={7} className="px-3 py-4 opacity-70">Načítám…</td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-3 py-4 opacity-70">Nic k zobrazení.</td>
              </tr>
            ) : (
              filtered.map((m) => (
                <tr key={m.id} className="[&>td]:px-3 [&>td]:py-2 align-top">
                  <td className="font-mono text-xs opacity-80">{m.id}</td>
                  <td className="font-mono text-xs opacity-70">{m.originalId || "—"}</td>
                  <td className="font-mono text-xs">{m.authorId}</td>
                  <td className="whitespace-pre-wrap">{m.text}</td>
                  <td className="opacity-80">{new Date(m.createdAt).toLocaleString()}</td>
                  <td className="opacity-70">{new Date(m.archivedAt).toLocaleString()}</td>
                  <td className="font-mono text-xs opacity-80">{m.archivedBy}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
