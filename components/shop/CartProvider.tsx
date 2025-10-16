"use client";
import React, { createContext, useContext, useMemo, useState } from "react";

type CartItem = { id: string; qty: number };

export type CartContextValue = {
  totalQty: number;
  items: CartItem[];
  add: (id: string) => void;
  remove: (id: string) => void;
  clear: () => void;
};

const CartContext = createContext<CartContextValue | null>(null);

export function useCart(): CartContextValue {
  const c = useContext(CartContext);
  if (!c) throw new Error("useCart must be used within <CartProvider/>");
  return c;
}

function readLS(): CartItem[] {
  try {
    const raw = localStorage.getItem("rgs-cart");
    const arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

function writeLS(items: CartItem[]) {
  try {
    localStorage.setItem("rgs-cart", JSON.stringify(items));
    window.dispatchEvent(new Event("rgs-cart-updated"));
  } catch {}
}

export default function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(() => readLS());

  const add = (id: string) => {
    setItems((prev) => {
      const f = prev.find((i) => i.id === id);
      const next = f ? prev.map((i) => (i.id === id ? { ...i, qty: i.qty + 1 } : i)) : [...prev, { id, qty: 1 }];
      writeLS(next);
      return next;
    });
  };

  const remove = (id: string) => {
    setItems((prev) => {
      const next = prev.filter((i) => i.id !== id);
      writeLS(next);
      return next;
    });
  };

  const clear = () => {
    setItems([]);
    writeLS([]);
  };

  const totalQty = useMemo(() => items.reduce((sum, i) => sum + i.qty, 0), [items]);

  const value = useMemo(() => ({ items, add, remove, clear, totalQty }), [items, totalQty]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}
