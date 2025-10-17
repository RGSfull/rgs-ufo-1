"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";

const PRESETS = [
  { value: 0, label: "Vypnuto (navždy)" },
  { value: 5, label: "5 s" },
  { value: 60, label: "1 min" },
  { value: 900, label: "15 min" },
  { value: 1800, label: "30 min" },
  { value: 3600, label: "1 h" },
  { value: 86400, label: "1 den" },
] as const;

type PresetValue = (typeof PRESETS)[number]["value"];

type TtlMenuProps = {
  kind: "dm" | "group";
  targetId: string | null | undefined;
};

export default function TtlMenu({ kind, targetId }: TtlMenuProps) {
  const [current, setCurrent] = useState<number>(0);
  const [loaded, setLoaded] = useState(false);
  const [pending, startTransition] = useTransition();
  const detailsRef = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    if (!targetId) return;
    let cancelled = false;
    async function load() {
      try {
        const res = await fetch(`/api/${kind === "dm" ? `dm/${targetId}` : `groups/${targetId}`}/settings`, {
          cache: "no-store",
        });
        if (!res.ok) throw new Error(`Failed to load TTL (${res.status})`);
        const data = (await res.json()) as { messageTtlSeconds?: number };
        if (!cancelled) {
          setCurrent(normalizeTtl(data.messageTtlSeconds));
          setLoaded(true);
        }
      } catch (err) {
        console.error("TTL load failed", err);
        if (!cancelled) {
          setCurrent(0);
          setLoaded(true);
        }
      }
    }
    setLoaded(false);
    load();
    return () => {
      cancelled = true;
    };
  }, [kind, targetId]);

  const label = useMemo(() => {
    const preset = PRESETS.find((p) => p.value === current);
    if (preset) return preset.label;
    if (!current) return "Vypnuto (navždy)";
    if (current < 60) return `${current} s`;
    if (current < 3600) return `${Math.round(current / 60)} min`;
    const hrs = current / 3600;
    if (hrs < 24) return `${hrs} h`;
    return `${Math.round(current / 86400)} den`;
  }, [current]);

  function handleSelect(value: PresetValue) {
    if (!targetId) return;
    detailsRef.current?.removeAttribute("open");
    startTransition(async () => {
      try {
        const res = await fetch(`/api/${kind === "dm" ? `dm/${targetId}` : `groups/${targetId}`}/settings`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ messageTtlSeconds: value }),
        });
        if (!res.ok) throw new Error(`Failed to update TTL (${res.status})`);
        const data = (await res.json()) as { messageTtlSeconds?: number };
        setCurrent(normalizeTtl(data.messageTtlSeconds));
      } catch (err) {
        console.error("TTL update failed", err);
      }
    });
  }

  return (
    <details ref={detailsRef} className="relative">
      <summary className="cursor-pointer select-none px-2 py-1 rounded-md hover:bg-white/10 transition-colors">
        <span className="mr-2">⚙</span>
        <span className="text-xs opacity-70">
          {pending ? "…" : loaded ? label : "Načítám…"}
        </span>
      </summary>
      <div className="absolute right-0 mt-2 w-48 rounded-xl border border-white/10 bg-zinc-900/95 p-2 space-y-1 z-10">
        <div className="px-2 py-1 text-xs opacity-70">Auto-mazání</div>
        {PRESETS.map((preset) => {
          const active = current === preset.value;
          return (
            <button
              key={preset.value}
              className={`w-full text-left px-2 py-1 rounded transition-colors ${
                active ? "bg-white/10" : "hover:bg-white/5"
              }`}
              onClick={() => handleSelect(preset.value)}
              type="button"
              disabled={pending}
            >
              {preset.label}
            </button>
          );
        })}
      </div>
    </details>
  );
}

function normalizeTtl(value: unknown) {
  const n = Number(value ?? 0);
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.floor(n);
}
