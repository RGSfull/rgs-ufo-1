// app/shop/page.tsx
"use client";
import { useEffect, useState } from "react";
import CartProvider, { useCart } from "@/components/shop/CartProvider";

type Product = { id: string; title: string; price: number; tag: string };
type TagFilter = "All" | "CBD" | "Gear" | "Sticker" | "Pack";
const TAG_OPTIONS: TagFilter[] = ["All", "CBD", "Gear", "Sticker", "Pack"];

const isTagFilter = (value: string): value is TagFilter => TAG_OPTIONS.includes(value as TagFilter);

function ShopInner() {
  const [items, setItems] = useState<Product[]>([]);
  const [q, setQ] = useState("");
  const [tag, setTag] = useState<TagFilter>("All");
  const cart = useCart();

  useEffect(() => {
    (async () => {
      const res = await fetch("/api/shop/products");
      const payload = (await res.json()) as { items?: Product[] };
      setItems(payload.items ?? []);
    })();
  }, []);

  const filtered = items.filter(p =>
    (tag === "All" || p.tag === tag) &&
    (q.trim() === "" || p.title.toLowerCase().includes(q.toLowerCase()))
  );

  return (
    <section className="p-4">
      <h1 className="text-lg font-semibold mb-2">Syndicate Shop</h1>

      <div className="flex items-center gap-2 mb-3">
        <input
          value={q}
          onChange={(e)=>setQ(e.target.value)}
          placeholder="Hledat…"
          className="text-sm px-3 py-2 rounded-lg border border-white/10 bg-white/5 outline-none"
        />
        <select
          value={tag}
          onChange={(e) => {
            const nextTag = e.target.value;
            if (isTagFilter(nextTag)) setTag(nextTag);
          }}
          className="text-sm px-3 py-2 rounded-lg border border-white/10 bg-white/5"
        >
          {TAG_OPTIONS.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
        <div className="ml-auto text-xs opacity-80">Košík: {cart.totalQty} ks</div>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map(p => (
          <div key={p.id} className="p-4 rounded-2xl border border-white/10 bg-white/5">
            <div className="h-28 rounded-xl border border-white/10 bg-white/10 mb-3"/>
            <div className="text-sm font-semibold">{p.title}</div>
            <div className="text-xs opacity-70 mt-1">{p.tag}</div>
            <div className="mt-3 flex items-center justify-between">
              <div className="text-sm font-medium">${p.price}</div>
              <button
                onClick={()=>cart.add(p.id)}
                className="px-3 py-1 text-xs rounded-lg bg-gradient-to-r from-pink-500/60 to-violet-500/60 border border-white/10 hover:from-pink-500/70 hover:to-violet-500/70"
              >
                Do košíku
              </button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

export default function ShopPage() {
  return (
    <CartProvider>
      <ShopInner />
    </CartProvider>
  );
}