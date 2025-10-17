"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

export default function ProfileEditorModal() {
  const router = useRouter();
  const sp = useSearchParams();
  const open = sp?.get("profile") === "edit";

  const [me, setMe] = useState<any>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [tag, setTag] = useState("");
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    (async () => {
      const r = await fetch("/api/profile", { cache: "no-store" });
      const j = await r.json();
      setMe(j.me);
      setName(j.me?.displayName ?? "");
      setPhone(j.me?.phoneE164 ?? "");
      setTag(j.me?.tag ?? "");
      setAvatarPreview(null);
      setDirty(false);
    })();
  }, [open]);

  function close() {
    const q = new URLSearchParams(sp?.toString() ?? "");
    q.delete("profile");
    router.push(`?${q.toString()}`, { scroll: false });
  }

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && (!dirty ? close() : confirmClose());
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
    // eslint-disable-next-line
  }, [open, dirty]);

  function markDirty() {
    if (!dirty) setDirty(true);
  }

  function confirmClose() {
    if (confirm("Zavřít bez uložení změn?")) close();
  }

  async function save() {
    const r = await fetch("/api/profile", {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ displayName: name, phoneE164: phone, tag }),
    });
    if (!r.ok) {
      alert("Chyba při ukládání profilu.");
      return;
    }
    setDirty(false);
    close();
  }

  async function onAvatarChange(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    setAvatarPreview(URL.createObjectURL(f));
    const fd = new FormData();
    fd.append("file", f);
    const r = await fetch("/api/profile/avatar", { method: "POST", body: fd });
    if (!r.ok) {
      alert("Nahrání avataru selhalo.");
      return;
    }
    setDirty(true);
  }

  async function removeAvatar() {
    await fetch("/api/profile/avatar", { method: "DELETE" });
    setAvatarPreview(null);
    setDirty(true);
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[100]">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => (!dirty ? close() : confirmClose())} />
      <div className="absolute inset-x-0 bottom-0 top-10 md:top-20 mx-auto w-full max-w-[720px] bg-white/[0.03] border border-white/15 rounded-t-2xl p-4 text-white overflow-auto">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-semibold text-[#E7006F]">Osobní údaje</h2>
          <div className="flex gap-2">
            <button className="px-3 py-1 rounded-lg bg-white/10 border border-white/10" onClick={() => (!dirty ? close() : confirmClose())}>
              Zrušit
            </button>
            <button className="px-3 py-1 rounded-lg bg-[#E7006F] text-black font-medium" onClick={save}>
              Uložit
            </button>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="relative h-20 w-20 rounded-full overflow-hidden ring-2 ring-[#E7006F]/60">
            {avatarPreview ? (
              <img src={avatarPreview} alt="preview" className="w-full h-full object-cover" />
            ) : me?.avatarUrl ? (
              <img src={me?.avatarUrl} alt="avatar" className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full grid place-items-center bg-white/10 text-lg">{(me?.displayName?.[0] ?? me?.email?.[0] ?? "U").toUpperCase()}</div>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            <label className="px-3 py-1 rounded-lg bg-white/10 border border-white/10 cursor-pointer">
              Změnit
              <input ref={fileRef} className="hidden" type="file" accept="image/*" onChange={(e) => { markDirty(); onAvatarChange(e); }} />
            </label>
            {(avatarPreview || me?.avatarUrl) && (
              <button className="px-3 py-1 rounded-lg bg-white/10 border border-white/10" onClick={removeAvatar}>
                Odebrat
              </button>
            )}
          </div>
        </div>

        {/* 🔽 ponech: avatar (změna/odebrat), jméno, e-mail (readonly, pokud tak chceš), telefon, tag */}
        <div className="grid gap-3 mt-4">
          <div>
            <label className="text-sm opacity-70">Jméno</label>
            <input className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 focus:ring-1 focus:ring-[#E7006F]/70" value={name} onChange={(e) => { setName(e.target.value); markDirty(); }} placeholder="Zobrazované jméno" />
          </div>
          <div>
            <label className="text-sm opacity-70">Telefon (E.164)</label>
            <input className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 focus:ring-1 focus:ring-[#E7006F]/70" value={phone} onChange={(e) => { setPhone(e.target.value); markDirty(); }} placeholder="+420123456789" />
          </div>
          <div>
            <label className="text-sm opacity-70">Tag / handle</label>
            <input className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 focus:ring-1 focus:ring-[#E7006F]/70" value={tag ?? ""} onChange={(e) => { setTag(e.target.value); markDirty(); }} placeholder="např. bratr_7" />
            <p className="text-xs opacity-60 mt-1">3–20 znaků a-z 0-9 _ . (bez diakritiky), unikátní</p>
          </div>
        </div>
      </div>
    </div>
  )
}
