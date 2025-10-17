"use client";

import { useState, Suspense } from "react";
import { signIn } from "next-auth/react";
import { useSearchParams } from "next/navigation";

function LoginForm() {
  const sp = useSearchParams();
  const callbackUrl = sp?.get("callbackUrl") || "/";
  const [email, setEmail] = useState("admin@rgs-ufo.local");
  const [password, setPassword] = useState("admin123");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const res = await signIn("credentials", { email, password, redirect: false, callbackUrl });
    setLoading(false);
    if (!res || res.error) {
      setError("Špatný email nebo heslo");
      return;
    }
    window.location.href = res.url ?? "/";
  }

  return (
    <div className="flex min-h-screen items-center justify-center p-6">
      <form onSubmit={onSubmit} className="rg-card">
        <div className="rg-title">INNER CIRCLE</div>
        <input className="rg-input" type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="E-mail" />
        <input className="rg-input mt-2" type="password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="Heslo" />
        {error && <div className="text-xs text-red-400 mt-2">{error}</div>}
        <button className="rg-btn" disabled={loading}>{loading ? "Přihlašuji…" : "Přihlásit"}</button>
        <div className="rg-hint">Nemáš účet? <a className="underline" href="/register">Registrace</a></div>
      </form>
    </div>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<div className="p-6">Načítám…</div>}>
      <LoginForm />
    </Suspense>
  );
}
