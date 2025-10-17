"use client";
import { useEffect, useRef, useState } from "react";

export default function ProfileSettingsPage() {
  const [loading, setLoading] = useState(true);
  const [me, setMe] = useState<{ displayName?: string | null; email?: string; avatarUrl?: string | null; phoneE164?: string | null; tag?: string | null; profiles?: any[] }>({});
  const [name, setName] = useState("");
  const [preview, setPreview] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    (async () => {
      const r = await fetch("/api/profile", { cache: "no-store" });
      const j = await r.json();
      setMe(j.me ?? {});
      setName(j.me?.displayName ?? "");
      setLoading(false);
    })();
  }, []);

  async function saveName() {
    const r = await fetch("/api/profile", {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ displayName: name }),
    });
    if (r.ok) {
      const j = await r.json();
      setMe(j.me);
    }
  }

  async function onFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    const url = URL.createObjectURL(f);
    setPreview(url);
    const fd = new FormData();
    fd.append("file", f);
    const r = await fetch("/api/profile/avatar", { method: "POST", body: fd });
    if (r.ok) {
      const j = await r.json();
      setMe((m) => ({ ...m, avatarUrl: j.avatarUrl }));
      setPreview(null);
    }
  }

  async function removeAvatar() {
    await fetch("/api/profile/avatar", { method: "DELETE" });
    setMe((m) => ({ ...m, avatarUrl: null }));
    setPreview(null);
    if (fileRef.current) fileRef.current.value = "";
  }

  if (loading) return <div className="p-6 text-sm opacity-70">Načítám profil…</div>;

  return (
    <div className="min-h-[100dvh] bg-gradient-to-b from-[#050404] via-[#0b090a] to-[#0d0b0c] text-white px-4 py-6 flex justify-center">
      <div className="w-full max-w-[720px] space-y-6">
        <h1 className="text-2xl font-semibold tracking-wider text-[#E7006F]">Můj profil</h1>

        {/* Avatar + jméno */}
        <div className="bg-white/[0.03] border border-white/15 rounded-xl p-4 backdrop-blur-sm">
          <div className="flex items-center gap-4">
            {/* Avatar náhled */}
            <div className="relative h-20 w-20 rounded-full overflow-hidden ring-2 ring-[#E7006F]/60">
              {preview ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={preview} alt="preview" className="h-full w-full object-cover" />
              ) : me.avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={me.avatarUrl} alt="avatar" className="h-full w-full object-cover" />
              ) : (
                <div className="h-full w-full grid place-items-center bg-white/10 text-lg">
                  {(me.displayName?.charAt(0) || me.email?.charAt(0) || "U").toUpperCase()}
                </div>
              )}
            </div>

            <div className="flex-1">
              <label className="block text-sm opacity-70 mb-1">Jméno</label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Tvoje zobrazované jméno"
                className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 focus:outline-none focus:ring-1 focus:ring-[#E7006F]/70"
              />
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <button
              onClick={saveName}
              className="px-4 py-2 rounded-xl bg-[#E7006F] text-black font-medium shadow-[0_0_10px_rgba(231,0,111,.25)] hover:brightness-110 active:scale-[0.98]"
            >
              Uložit jméno
            </button>

            <label className="px-4 py-2 rounded-xl bg-white/10 border border-white/10 cursor-pointer hover:bg-white/15">
              Změnit avatar
              <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={onFileChange} />
            </label>

            {me.avatarUrl && (
              <button onClick={removeAvatar} className="px-4 py-2 rounded-xl bg-white/10 border border-white/10 hover:bg-white/15">
                Odebrat avatar
              </button>
            )}
          </div>
        </div>

        {/* Profily + Telefon + Tag */}
        <section className="bg-white/[0.03] border border-white/15 rounded-xl p-4 mt-6">
          <h2 className="font-semibold mb-3">Profily</h2>

          <div className="flex flex-wrap gap-2 mb-3">
            {me?.profiles?.map((p: any) => (
              <button
                key={p.id}
                className={`px-3 py-1 rounded-full border ${p.isDefault ? "bg-[#E7006F] text-black border-[#E7006F]/70" : "bg-white/10 border-white/10"}`}
                onClick={async () => {
                  await fetch("/api/profile/profiles", {
                    method: "PUT",
                    headers: { "content-type": "application/json" },
                    body: JSON.stringify({ id: p.id, setDefault: true }),
                  });
                  const r = await fetch("/api/profile");
                  const j = await r.json();
                  setMe(j.me);
                }}
              >
                {p.label}
                {p.isDefault ? " • výchozí" : ""}
              </button>
            ))}

            <button
              className="px-3 py-1 rounded-full bg-white/10 border border-white/10 hover:bg-white/15"
              onClick={async () => {
                await fetch("/api/profile/profiles", {
                  method: "POST",
                  headers: { "content-type": "application/json" },
                  body: JSON.stringify({ label: "Nový profil" }),
                });
                const r = await fetch("/api/profile");
                const j = await r.json();
                setMe(j.me);
              }}
            >
              + Přidat profil
            </button>
          </div>

          {/* Telefon */}
          <div className="mt-4 grid sm:grid-cols-[200px_1fr_auto] items-center gap-2">
            <label className="text-sm opacity-70">Telefon (E.164)</label>
            <input
              value={me?.phoneE164 || ""}
              onChange={(e) => setMe({ ...me, phoneE164: e.target.value })}
              placeholder="+420123456789"
              className="bg-white/5 border border-white/10 rounded-xl px-3 py-2 focus:ring-1 focus:ring-[#E7006F]/70"
            />
            <button
              onClick={async () => {
                await fetch("/api/profile", {
                  method: "PUT",
                  headers: { "content-type": "application/json" },
                  body: JSON.stringify({ phoneE164: me?.phoneE164 || null }),
                });
              }}
              className="px-3 py-2 rounded-xl bg-[#E7006F] text-black"
            >
              Uložit
            </button>
          </div>

          {/* Tag/handle */}
          <div className="mt-3 grid sm:grid-cols-[200px_1fr_auto_auto] items-center gap-2">
            <label className="text-sm opacity-70">Tag / handle</label>
            <input
              value={me?.tag || ""}
              onChange={(e) => setMe({ ...me, tag: e.target.value })}
              placeholder="např. brux_7"
              className="bg-white/5 border border-white/10 rounded-xl px-3 py-2 focus:ring-1 focus:ring-[#E7006F]/70"
            />
            <button
              onClick={async () => {
                const r = await fetch("/api/profile", {
                  method: "PUT",
                  headers: { "content-type": "application/json" },
                  body: JSON.stringify({ tag: me?.tag || null }),
                });
                if (!r.ok) {
                  alert("Tag je neplatný nebo obsazený.");
                  return;
                }
              }}
              className="px-3 py-2 rounded-xl bg-[#E7006F] text-black"
            >
              Uložit
            </button>

            <button
              onClick={async () => {
                await fetch("/api/profile", {
                  method: "PUT",
                  headers: { "content-type": "application/json" },
                  body: JSON.stringify({ tag: null }),
                });
                const r = await fetch("/api/profile");
                const j = await r.json();
                setMe(j.me);
              }}
              className="px-3 py-2 rounded-xl bg-white/10 border border-white/10"
            >
              Vygenerovat
            </button>
          </div>
        </section>

        <section className="bg-white/[0.03] border border-white/15 rounded-xl p-4 mt-6">
          <h2 className="font-semibold mb-3">Vzhled & skiny (brzy)</h2>
          <div className="grid sm:grid-cols-2 gap-3">
            <button className="rounded-xl border border-white/10 bg-white/5 p-3 text-left">
              <div className="font-medium">RGS Noir</div>
              <div className="text-sm opacity-70">Temné pozadí, akcent #E7006F</div>
            </button>
            <button className="rounded-xl border border-white/10 bg-white/5 p-3 text-left opacity-50 cursor-not-allowed">
              <div className="font-medium">RGS Copper (coming)</div>
              <div className="text-sm opacity-70">Měděné akcenty, hlubší stíny</div>
            </button>
          </div>
        </section>

        {/* Info */}
        <div className="text-sm opacity-70">
          Obrázek se uloží v rozumné kvalitě (≤3 MB). Doporučený čtverec 512×512, bude se center-cropovat přes <em>object-fit: cover</em>.
        </div>
      </div>
    </div>
  );
}
