// app/chat/layout.tsx
"use client";

import { useEffect, useMemo, useState } from "react";
import { useMenu } from '@/app/providers/MenuProvider'
import Link from "next/link";
import { useSession } from "next-auth/react";
import Fab from "@/app/components/layout/Fab";
import ActionSheet from "@/app/components/layout/ActionSheet";

export default function ChatLayout({ children }: { children: React.ReactNode }) {
  const { data } = useSession();
  const user = data?.user;
  const { isOpen: menuOpen, toggle: toggleMenu, close: closeMenu } = useMenu();
  const [aiOpen, setAiOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [newOpen, setNewOpen] = useState(false);

  // klávesová zkratka pro vyhledávání
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const cmd = navigator.platform.includes("Mac") ? e.metaKey : e.ctrlKey;
      if (cmd && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((v) => !v);
      }
      if (e.key === "Escape") {
        setAiOpen(false);
        setSearchOpen(false);
        closeMenu();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const demoResults = useMemo(() => {
    if (!query.trim()) return [];
    // TODO: napoj reálné vyhledávání (users/rooms/messages)
    const all = [
      { type: "contact", label: "SUPERPOWER", href: "/contacts" },
      { type: "chat", label: "superowner ↔ SUPERPOWER", href: "/chat/cmgrgsdg0000w4cz76t0a0vv" },
      { type: "info", label: "Info & Řád", href: "/info" },
    ];
    return all.filter((r) => r.label.toLowerCase().includes(query.toLowerCase()));
  }, [query]);

  return (
    <div className="relative flex h-screen w-full bg-black text-white overflow-hidden">
      {/* === Sidebar (profil) === */}
      <aside
        className={`fixed top-0 left-0 z-40 h-full w-72 transform bg-zinc-950/95 backdrop-blur-lg border-r border-white/10 transition-transform duration-300 ${
          menuOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex flex-col h-full px-4 py-5">
          {/* Profil */}
          <div className="flex items-center gap-3 mb-5">
            <div className="h-12 w-12 rounded-full bg-white/10 flex items-center justify-center font-bold">
              {user?.name?.slice(0, 2)?.toUpperCase() ?? "SU"}
            </div>
            <div className="flex flex-col">
              <span className="font-semibold text-sm">
                {user?.name ?? "superowner@rgsufo.local"}
              </span>
              <span className="text-xs opacity-60">
                {user?.email ?? "superowner@rgsufo.local"}
              </span>
            </div>
          </div>

          <textarea
            placeholder="„Sem může přijít tvoje motto.“"
            className="w-full rounded-lg bg-white/5 border border-white/10 text-sm text-white/80 px-2 py-1 mb-5 resize-none"
            rows={2}
          />

          <div className="flex items-center gap-3 mb-6 text-sm">
            <label className="flex items-center gap-2">
              <input type="checkbox" /> Night
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" defaultChecked /> Ghost
            </label>
          </div>

          <nav className="flex flex-col gap-2 mb-auto">
            {[
              { href: "/contacts", label: "Kontakty" },
              { href: "/chat", label: "Chaty" },
              { href: "/settings", label: "Nastavení" },
              { href: "/invite", label: "Pozvat přátele" },
              { href: "/info", label: "Info & Řád" },
            ].map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="rounded-md border border-white/10 bg-white/5 px-3 py-2 text-sm hover:bg-white/10 transition-colors"
                onClick={() => closeMenu()}
              >
                {link.label}
              </Link>
            ))}
          </nav>

          <button className="mt-4 rounded-md border border-white/10 bg-white/5 py-2 text-sm hover:bg-white/10">
            Odhlásit
          </button>

          <div className="mt-auto pt-4 text-xs opacity-50">v11 AETHER • © RGS</div>
        </div>
      </aside>

      {/* Overlay pro sidebar na mobilech */}
      {menuOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/50 backdrop-blur-sm md:hidden"
          onClick={() => closeMenu()}
        />
      )}

      {/* === Hlavní sloupec === */}
  <div className="flex-1 overflow-y-auto">
        {/* Topbar */}
        <header className="flex items-center justify-between px-4 py-3 border-b border-white/10 bg-black/70 backdrop-blur-md sticky top-0 z-20">
          <button
            aria-label="Menu"
            onClick={() => toggleMenu()}
            className="p-2 rounded-md hover:bg-white/10 transition-colors"
          >
            {/* hamburger */}
            <span className="block w-5 h-0.5 bg-white mb-1" />
            <span className="block w-5 h-0.5 bg-white mb-1" />
            <span className="block w-5 h-0.5 bg-white" />
          </button>

          <h1 className="font-semibold tracking-wide text-pink-400">INNER CIRCLE</h1>

          <div className="flex items-center gap-2">
            {/* Lupa = Search */}
            <button
              aria-label="Search (Ctrl/Cmd+K)"
              onClick={() => setSearchOpen(true)}
              className="p-2 rounded-md hover:bg-white/10 transition-colors"
              title="Hledat (Ctrl/Cmd+K)"
            >
              {/* simple lupa */}
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" className="opacity-90">
                <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="2" />
                <path d="M20 20L16.65 16.65" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
            </button>

            {/* Mozek = AI */}
            <button
              aria-label="AI panel"
              onClick={() => setAiOpen(true)}
              className="p-2 rounded-md hover:bg-white/10 transition-colors"
              title="AI (RGS·UFO Aether)"
            >
              {/* minimalistický mozek */}
              <svg viewBox="0 0 64 64" width="20" height="20" className="opacity-90">
                <path
                  d="M24 8c-6 0-10 5-10 11v2c-4 2-6 6-6 11 0 7 6 13 13 13h9V8h-6zM40 8c6 0 10 5 10 11v2c4 2 6 6 6 11 0 7-6 13-13 13h-9V8h6z"
                  fill="currentColor"
                />
              </svg>
            </button>
          </div>
        </header>

        {/* Obsah stránek s jednotnou šířkou */}
        <div className="p-4">
          <div className="mx-auto w-full max-w-screen-sm">{children}</div>
        </div>
      </div>

      {/* Globální FAB + ActionSheet „Nový…“ */}
      <Fab onClick={() => setNewOpen(true)} />
      <ActionSheet
        open={newOpen}
        onClose={() => setNewOpen(false)}
        onCreate={(type) => {
          setNewOpen(false);
          // TODO: route or open respective creation flow
          // e.g., router.push(`/new/${type}`)
        }}
      />

      {/* === SEARCH COMMAND-PALETTE === */}
      {searchOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-24 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-xl rounded-2xl border border-white/15 bg-zinc-950 p-4 shadow-xl">
            <div className="flex items-center gap-2">
              <svg width="18" height="18" viewBox="0 0 24 24" className="opacity-80">
                <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="2" fill="none" />
                <path d="M20 20L16.65 16.65" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Hledej jméno, kanál, zprávu… (Ctrl/Cmd+K)"
                className="flex-1 bg-transparent outline-none text-base placeholder:opacity-60"
              />
              <button
                className="px-2 py-1 text-sm rounded-md bg-white/10 hover:bg-white/15"
                onClick={() => setSearchOpen(false)}
              >
                Esc
              </button>
            </div>

            <div className="mt-3 max-h-72 overflow-y-auto space-y-1">
              {demoResults.length === 0 ? (
                <div className="text-sm opacity-60 px-1 py-2">Začni psát pro výsledky…</div>
              ) : (
                demoResults.map((r, i) => (
                  <Link
                    key={i}
                    href={r.href}
                    className="block rounded-lg px-3 py-2 hover:bg-white/10 transition-colors"
                    onClick={() => setSearchOpen(false)}
                  >
                    <div className="text-sm font-medium">{r.label}</div>
                    <div className="text-xs opacity-60">{r.type}</div>
                  </Link>
                ))
              )}
            </div>
          </div>
          <div className="absolute inset-0 -z-10" onClick={() => setSearchOpen(false)} />
        </div>
      )}

      {/* === AI PANEL (Mozek) === */}
      {aiOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-sm">
          <div className="h-full w-full max-w-md border-l border-white/10 bg-zinc-950 p-4">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <svg viewBox="0 0 64 64" width="20" height="20" className="opacity-90">
                  <path
                    d="M24 8c-6 0-10 5-10 11v2c-4 2-6 6-6 11 0 7-6 13-13 13h9V8h-6zM40 8c6 0 10 5 10 11v2c4 2 6 6 6 11 0 7-6 13-13 13h-9V8h6z"
                    fill="currentColor"
                  />
                </svg>
                <h3 className="font-semibold">Aether · Inteligence</h3>
              </div>
              <button
                className="rounded-md px-2 py-1 text-sm bg-white/10 hover:bg-white/15"
                onClick={() => setAiOpen(false)}
              >
                Zavřít
              </button>
            </div>

            {/* Placeholder pro prompt */}
            <div className="space-y-3">
              <textarea
                rows={4}
                placeholder="Zeptej se… vygeneruj plán, filtr zpráv, rychlou odpověď, návrh kanálu…"
                className="w-full rounded-lg bg-white/5 border border-white/10 p-3 text-sm"
              />
              <div className="flex justify-end">
                <button className="rounded-lg px-4 py-2 bg-pink-600/80 hover:bg-pink-600 transition-colors text-sm">
                  Spustit
                </button>
              </div>
            </div>

            {/* Tipy */}
            <div className="mt-4 text-xs opacity-60 space-y-1">
              <p>• Přepíšeme do /api/aether – sem pak pošli fetch.</p>
              <p>• Akce: sumarizace chatu, návrh odpovědi, vytvořit pravidla kanálu.</p>
            </div>
          </div>
          <div className="flex-1" onClick={() => setAiOpen(false)} />
        </div>
      )}
    </div>
  );
}
