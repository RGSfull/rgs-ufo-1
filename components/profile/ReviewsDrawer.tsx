"use client";
import { useEffect, useState } from "react";
import Avatar from "@/components/ui/Avatar";
import StarRating from "@/components/ui/StarRating";

type Review = {
  id: string;
  stars: number;
  comment?: string | null;
  createdAt: string;
  author?: { id: string; displayName?: string | null; avatarUrl?: string | null } | null;
};

export default function ReviewsDrawer({ userId, onClose }: { userId: string; onClose: () => void }) {
  const [items, setItems] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let live = true;
    (async () => {
      try {
        const r = await fetch(`/api/vendor/ratings?userId=${userId}`, { cache: "no-store" });
        const j = await r.json();
        if (!live) return;
        setItems(j.list ?? []);
      } finally {
        if (live) setLoading(false);
      }
    })();
    const onEsc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onEsc);
    return () => document.removeEventListener("keydown", onEsc);
  }, [userId, onClose]);

  return (
    <div className="fixed inset-0 z-[110]">
      {/* backdrop */}
      <button
        type="button"
        onClick={onClose}
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        aria-label="Zavřít recenze"
      />
      {/* panel */}
      <div className="absolute right-0 top-0 h-full w-full sm:w-[520px]
                      bg-white/[0.03] border-l border-white/15 shadow-[0_0_40px_rgba(0,0,0,.5)]
                      overflow-auto">
        <div className="p-4 flex items-center justify-between border-b border-white/10">
          <div className="text-base font-semibold">Recenze</div>
          <button type="button" onClick={onClose}
                  className="px-2 py-1 rounded-lg bg-white/10 border border-white/10 hover:bg-white/15">
            ✕
          </button>
        </div>

        {loading ? (
          <div className="p-4 text-sm opacity-70">Načítám…</div>
        ) : items.length === 0 ? (
          <div className="p-4 text-sm opacity-70">Zatím žádné recenze.</div>
        ) : (
          <ul className="p-4 space-y-3">
            {items.map((r) => (
              <li key={r.id} className="bg-white/5 border border-white/10 rounded-xl p-3">
                <div className="flex items-start gap-3">
                  <Avatar
                    src={r.author?.avatarUrl ?? undefined}
                    fallback={r.author?.displayName ?? "U"}
                    size={36}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <div className="font-medium text-sm truncate">
                        {r.author?.displayName ?? "Uživatel"}
                      </div>
                      <div className="text-[11px] opacity-60 whitespace-nowrap">
                        {new Date(r.createdAt).toLocaleDateString()}
                      </div>
                    </div>
                    <div className="mt-1">
                      <StarRating value={r.stars} readOnly size={14} />
                    </div>
                    {r.comment ? (
                      <div className="mt-1 text-sm opacity-90 whitespace-pre-wrap">
                        {r.comment}
                      </div>
                    ) : null}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
