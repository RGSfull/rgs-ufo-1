"use client";

import { useEffect, useRef, useState } from "react";
import { fmtTime } from "@/lib/time";
import { statusForMe } from "@/lib/messageStatus";

type Props = {
  m: any;
  meId: string;
  onReply: (m: any) => void;
  onEdit: (id: string, content: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onReact: (id: string, emoji: string) => Promise<void>;
};

export default function Bubble({ m, meId, onReply, onEdit, onDelete, onReact }: Props) {
  const mine = m.authorId === meId;
  const [open, setOpen] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [draft, setDraft] = useState((m.text ?? m.content) as string);

  const anchorRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  // Zavřít flyout klikem mimo/ESC/scroll
  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (panelRef.current?.contains(e.target as Node)) return;
      if (anchorRef.current?.contains(e.target as Node)) return;
      setOpen(false);
    };
    const onEsc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    const onScroll = () => setOpen(false);
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onEsc);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('keydown', onEsc);
      window.removeEventListener('scroll', onScroll);
    };
  }, [open]);

  // Zarovnání panelu k okraji bubliny
  const sideClass = mine ? 'right-0' : 'left-0';

  // EDIT mód uvnitř bubliny
  if (editMode) {
    return (
      <div className={`w-full flex ${mine ? "justify-end" : "justify-start"}`}>
        <div className={`inline-block w-fit max-w-[84vw] sm:max-w-[65ch] px-3 py-2 sm:px-4 sm:py-2 rounded-2xl border chat-text leading-[1.35]
                         ${mine ? "bg-[#E7006F] text-black border-[#E7006F]/70" : "bg-white/5 text-white border-white/10"}`}>
          <textarea
            className="w-full bg-transparent outline-none resize-none"
            rows={2}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
          />
          <div className="mt-2 flex gap-3 text-[11px] opacity-80">
            <button type="button" onClick={async () => { await onEdit(m.id, draft.trim()); setEditMode(false); }}>Uložit</button>
            <button type="button" onClick={() => { setEditMode(false); setDraft((m.text ?? m.content) as string); }}>Zrušit</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="contents">
      {/* Řádek s bublinou */}
      <div className={`w-full flex ${mine ? "justify-end" : "justify-start"}`}>
        <div
          ref={anchorRef}
          onClick={() => setOpen((v) => !v)}
          className={`relative inline-block w-fit max-w-[84vw] sm:max-w-[65ch] px-3 py-2 sm:px-4 sm:py-2 rounded-2xl border cursor-pointer chat-text leading-[1.35]
                      ${mine ? "bg-[#E7006F] text-black border-[#E7006F]/70" : "bg-white/5 text-white border-white/10"}`}
        >
          {m.parent && (
            <div className="mb-1 text-[11px] opacity-70 border-l border-white/20 pl-2">
              {(() => {
                const p = ((m.parent as any)?.text ?? (m.parent as any)?.content) as string | undefined;
                const clipped = typeof p === 'string' ? (p.length > 60 ? p.slice(0, 60) + '…' : p) : '';
                return <span className="inline-block">↩ {clipped}</span>;
              })()}
            </div>
          )}
          {(m.text ?? m.content) as any}

          {/* MINIFLYOUT – nad bublinou, jen když open === true */}
          {open && (
            <div
              ref={panelRef}
              className={`absolute -top-2 ${sideClass} -translate-y-full z-50
                          flex items-center gap-1 px-1.5 py-1 rounded-full
                          bg-black/75 backdrop-blur border border-white/10 shadow-lg`}
              onClick={(e)=> e.stopPropagation()}
              style={{ maxWidth: 'min(92vw, 520px)' }}
            >
              <button type="button" className="fly bg-white/10 hover:bg-white/15" onClick={() => { onReply(m); setOpen(false); }}>↩︎</button>
              {mine && (
                <span className="inline-flex">
                  <button type="button" className="fly bg-white/10 hover:bg-white/15" onClick={() => { setEditMode(true); setOpen(false); }}>✎</button>
                  <button type="button" className="fly bg-white/10 hover:bg-white/15" onClick={() => { onDelete(m.id); setOpen(false); }}>🗑</button>
                </span>
              )}
              <button type="button" className="fly bg-white/10 hover:bg-white/15" onClick={() => onReact(m.id, '❤️')}>❤️</button>
              <button type="button" className="fly bg-white/10 hover:bg-white/15" onClick={() => onReact(m.id, '🔥')}>🔥</button>
              <button type="button" className="fly bg-white/10 hover:bg-white/15" onClick={() => onReact(m.id, '🫵')}>🫵</button>
            </div>
          )}
        </div>
      </div>

      {/* META POD BUBLINOU — nejdřív REAKCE, pak čas a stav */}
      <div className={`mt-1 text-[11px] sm:text-[10px] flex items-center gap-2 ${mine?"justify-end":"justify-start"}`}>
        {!!m.reactions?.length && (
          <span className="react-row">
            {Object.entries(groupReactions(m.reactions)).map(([e, c]) => (
              <span key={e} className="px-1 rounded bg-white/10">{e} {c as any}</span>
            ))}
          </span>
        )}
        <span className="opacity-70">{fmtTime(m.createdAt)}</span>
        {mine && (
          statusForMe(m) === "FAILED"    ? <span className="opacity-70">⚠️ nedoručeno</span> :
          statusForMe(m) === "READ"      ? <span className="opacity-70">👁 zobrazeno</span> :
          statusForMe(m) === "DELIVERED" ? <span className="opacity-70">✔✔ doručeno</span> :
                                            <span className="opacity-70">✔ odesláno</span>
        )}
      </div>
    </div>
  );
}

function groupReactions(rs: any[]) {
  const map: Record<string, number> = {};
  for (const r of rs) map[r.emoji] = (map[r.emoji] ?? 0) + 1;
  return map;
}
