"use client";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Avatar from "@/components/ui/Avatar";
import StarRating from "@/components/ui/StarRating";
import ReviewsDrawer from "@/components/profile/ReviewsDrawer"; // ← přidáno
import ProfileActions from "@/components/ProfileActions";

export default function ProfileSlideOver({ userId, onClose }:{
  userId: string; onClose: () => void;
}) {
  const [u, setU] = useState<any>(null);
  const [meta, setMeta] = useState<{average:string, count:number} | null>(null);
  const [status, setStatus] = useState<any | null>(null);
  const [stars, setStars] = useState(0);
  const [note, setNote] = useState("");
  const [showReviews, setShowReviews] = useState(false); // ← přidáno
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    let live = true;
    (async () => {
      const uRes = await fetch(`/api/users/${userId}/public`, { cache: "no-store" });
      const uJson = await uRes.json().catch(() => ({}));
      const rRes = await fetch(`/api/vendor/ratings?userId=${userId}`, { cache: "no-store" });
      const rJson = await rRes.json().catch(() => ({}));
      // viewer-specific flags (pokud endpoint není, nech defaulty)
      let st: { isContact: boolean; isBlocked: boolean; isMuted: boolean } = { isContact: false, isBlocked: false, isMuted: false };
      try {
        // prefer profile endpoint which returns user + relation for authenticated viewer
        const sRes = await fetch(`/api/profile/${userId}`, { cache: "no-store" });
        if (sRes.ok) {
          const s = await sRes.json();
          st = s.relation ?? null;
        }
      } catch {}
      if (!live) return;
      setU(uJson.user ?? null);
      setMeta({ average: String(rJson.average ?? "0.0"), count: Number(rJson.count ?? 0) });
      setStatus(st);
      document.body.style.overflow = "hidden";          // ← scroll-lock
      setMounted(true);
    })();
    const onEsc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onEsc);
    return () => {
      live = false;
      document.removeEventListener("keydown", onEsc);
      document.body.style.overflow = "";                // ← restore scroll
    };
  }, [userId, onClose]);

  async function submit() {
    await fetch("/api/vendor/ratings", {
      method: "POST",
      headers: { "content-type":"application/json" },
      body: JSON.stringify({ targetUserId: userId, stars, comment: note.slice(0,150) })
    });
    const r = await fetch(`/api/vendor/ratings?userId=${userId}`, { cache: "no-store" }).then(x=>x.json());
    setMeta({ average: r.average ?? "0.0", count: r.count ?? 0 });
    setStars(0); setNote("");
  }

  // ProfileActions handles its own action calls; we simply fetch relation via profile endpoint

  if (!mounted) return null; // wait until portal is available

  const portal = (
    <div className="fixed inset-0 z-[99999]">
      {/* BACKDROP – tmavý + blur, chat lehce prosvítá */}
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* PANEL – slide z pravé strany */}
      <div
        role="dialog" aria-modal="true"
        className="absolute right-0 top-0 h-full w-full sm:w-[420px]
                   bg-white/[0.03] border-l border-white/15
                   shadow-[0_0_40px_rgba(0,0,0,.5)]
                   transition-transform duration-150 ease-out
                   overflow-auto"
      >
        {/* header */}
        <div className="p-4 flex items-center gap-3 border-b border-white/10">
          <Avatar src={u.avatarUrl ?? undefined} fallback={u.displayName ?? u.email ?? "U"} size={56}/>
          <div className="min-w-0">
            <div className="text-base font-semibold truncate">{u.displayName ?? u.email}</div>
            <div className="text-sm opacity-70 truncate">{u.email}</div>
            {meta && (
              <div className="text-sm opacity-90 mt-1">
                {/* ⭐ klikací rating → otevře Recenze */}
                <button
                  type="button"
                  onClick={() => setShowReviews(true)}
                  className="mt-1 text-sm opacity-90 hover:underline"
                  title="Zobrazit recenze"
                >
                  ⭐ {meta.average} <span className="opacity-60">({meta.count})</span>
                </button>
              </div>
            )}
          </div>
          <button type="button" onClick={onClose} className="ml-auto text-white/75 hover:text-white px-2 py-1">✕</button>
        </div>

        {/* Actions řádek */}
        <div className="p-4 pt-3 border-b border-white/10">
          <ProfileActions
            userId={userId}
            relation={status ?? { iSent: null, heSent: null, isMutual: false, contactCount: 0 }}
          />
        </div>

        {/* public bio / fields */}
        {u.bio && <div className="p-4 text-sm opacity-85 whitespace-pre-wrap">{u.bio}</div>}

        {/* rating form */}
        <div className="p-4 pt-0">
          <div className="bg-white/5 border border-white/10 rounded-xl p-3">
            <div className="text-sm font-medium mb-2">Ohodnotit uživatele</div>
            <StarRating value={stars} onChange={setStars} size={24}/>
            <textarea
              maxLength={150}
              value={note}
              onChange={(e)=>setNote(e.target.value.slice(0,150))}
              placeholder="Krátké hodnocení (max 150 znaků)…"
              className="mt-2 w-full bg-white/5 border border-white/10 rounded-lg p-2 text-sm resize-none"
              rows={3}
            />
            <div className="text-[11px] opacity-60 mt-1">{note.length}/150</div>
            <div className="mt-2 flex gap-2">
              <button type="button" onClick={submit}
                className="px-3 py-1.5 rounded-lg bg-[#E7006F] text-black font-medium hover:brightness-110">
                Odeslat
              </button>
              <button type="button" onClick={onClose}
                className="px-3 py-1.5 rounded-lg bg-white/10 border border-white/10 hover:bg-white/15">
                Zavřít
              </button>
            </div>
          </div>
        </div>
      </div>
      {/* animation handled via Tailwind utility classes */}
    </div>
  );

  // mount portal and optional ReviewsDrawer above it
  if (typeof document === 'undefined') return null;
  return (
    <>
      {createPortal(portal, document.body)}
      {showReviews ? <ReviewsDrawer userId={userId} onClose={() => setShowReviews(false)} /> : null}
    </>
  );
}
