"use client";

import { useEffect } from "react";
import { signOut } from "next-auth/react";

export default function LogoutPage() {
  useEffect(() => {
    void signOut({ callbackUrl: "/login" });
  }, []);

  return (
    <main className="min-h-dvh flex items-center justify-center p-6">
      <div className="w-full max-w-sm space-y-3 border p-4 rounded-lg text-center">
        <h1 className="text-xl font-semibold">Odlašuji…</h1>
        <p>
          Pokud nebudete přesměrováni, pokračujte na
          {" "}
          <a className="underline" href="/login">/login</a>.
        </p>
      </div>
    </main>
  );
}
