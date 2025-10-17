"use client";
import React, { createContext, useContext, useMemo, useState } from "react";

type MenuCtx = {
  isOpen: boolean;
  open: () => void;
  close: () => void;
  toggle: () => void;
};

const Ctx = createContext<MenuCtx | null>(null);

export function useMenu() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useMenu must be used within <MenuProvider>");
  return v;
}

export default function MenuProvider({ children }: { children: React.ReactNode }) {
  const [isOpen, setOpen] = useState(false);
  const api = useMemo<MenuCtx>(() => ({
    isOpen,
    open: () => setOpen(true),
    close: () => setOpen(false),
    toggle: () => setOpen((v) => !v),
  }), [isOpen]);
  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}
