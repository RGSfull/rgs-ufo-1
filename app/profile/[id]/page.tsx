
"use client";
import { useEffect, useState } from "react";
import Avatar from "@/components/ui/Avatar";
import StarRating from "@/components/ui/StarRating";
import ReviewsDrawer from "@/components/profile/ReviewsDrawer";
import { useAuth } from "@/lib/useAuth";
import { useParams } from "next/navigation";

export default function PublicProfile(){
  const params = useParams() as { id: string };
  const userId = params.id;
  const { user } = useAuth();
  const [meta,setMeta] = useState<any>(null);
  const [mine,setMine] = useState<number>(0);
  const [comment,setComment] = useState("");
  const [showReviews, setShowReviews] = useState(false); // ← přidáno

  useEffect(()=>{
    fetch(`/api/vendor/ratings?userId=${userId}`,{cache:"no-store"}).then(r=>r.json()).then(j=>setMeta(j));
  },[userId]);

  async function submit(){
    await fetch("/api/vendor/ratings",{method:"POST",headers:{ "content-type":"application/json" },
      body: JSON.stringify({ targetUserId:userId, stars: mine, comment })});
    const j= await fetch(`/api/vendor/ratings?userId=${userId}`,{cache:"no-store"}).then(r=>r.json());
    setMeta(j);
  }

  return (
    <div className="min-h-[100dvh] bg-gradient-to-b from-[#050404] via-[#0b090a] to-[#0d0b0c] text-white px-4 py-6 flex justify-center">
      <div className="w-full max-w-[720px] space-y-6">
        <div className="flex items-center gap-4">
          <Avatar src={meta?.user?.avatarUrl} fallback={meta?.user?.displayName ?? "U"} size={64}/>
          <div>
            <div className="text-xl font-semibold">{meta?.user?.displayName ?? meta?.userId}</div>
            <button type="button" onClick={()=>setShowReviews(true)}
                    className="flex items-center gap-2 hover:underline">
              <StarRating value={Number(meta?.average??0)} readOnly />
              <span className="opacity-70 text-sm">{meta?.average ?? "0.0"} ({meta?.count ?? 0})</span>
            </button>
          </div>
        </div>

        {/* Přidat / upravit vlastní hodnocení */}
        {user?.id !== userId && (
          <div className="bg-white/[0.03] border border-white/15 rounded-xl p-4 backdrop-blur-sm">
            <div className="mb-2 text-sm opacity-80">Tvoje hodnocení</div>
            <StarRating value={mine} onChange={setMine} />
            <textarea value={comment} onChange={e=>setComment(e.target.value)} placeholder="Krátký komentář (volitelně)"
              className="mt-3 w-full bg-white/5 border border-white/10 rounded-xl p-2 resize-none" rows={3} />
            <button onClick={submit}
              className="mt-3 px-4 py-2 rounded-xl bg-[#E7006F] text-black font-medium shadow-[0_0_10px_rgba(231,0,111,.25)]">
              Odeslat hodnocení
            </button>
          </div>
        )}

        {/* Poslední hodnocení */}
        <div className="space-y-3">
          {(meta?.list ?? []).map((r:any)=>(
            <div key={r.id} className="bg-white/[0.03] border border-white/15 rounded-xl p-3 flex items-start gap-3">
              <Avatar src={r.author?.avatarUrl} fallback={r.author?.displayName ?? "U"} size={36}/>
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <div className="font-semibold text-sm">{r.author?.displayName ?? r.author?.id}</div>
                  <StarRating value={r.stars} readOnly size={14}/>
                </div>
                {!!r.comment && <div className="text-sm opacity-90 mt-1 whitespace-pre-wrap">{r.comment}</div>}
                <div className="text-[11px] opacity-60 mt-1">{new Date(r.createdAt).toLocaleString()}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
      {showReviews ? <ReviewsDrawer userId={userId} onClose={()=>setShowReviews(false)} /> : null}
    </div>
  );
}
