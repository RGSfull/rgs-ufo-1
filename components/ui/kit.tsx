"use client";
import Link from "next/link";
import * as React from "react";

export function Card({ className = "", ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={
        "rounded-2xl border border-white/10 bg-white/5 shadow-sm " + className
      }
      {...props}
    />
  );
}

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className = "", ...props }, ref) => (
    <input
      ref={ref}
      className={
        "w-full rounded-xl bg-white/5 border border-white/10 px-3 py-2 text-sm outline-none focus:border-pink-500/60 " +
        className
      }
      {...props}
    />
  )
);
Input.displayName = "Input";

export function BackLink({ href = "/chat", children = "Zpět" }: { href?: string; children?: React.ReactNode }) {
  return (
    <Link href={href} className="inline-flex items-center gap-2 text-sm opacity-80 hover:opacity-100">
      <span className="inline-block rotate-180">➜</span>
      {children}
    </Link>
  );
}
