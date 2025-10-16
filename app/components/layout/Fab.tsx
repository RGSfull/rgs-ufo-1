"use client";

import { usePathname } from "next/navigation";
import { Pencil } from "lucide-react";

type Props = {
  onClick?: () => void;
  label?: string;
};

export default function Fab({ onClick, label = "Nová zpráva" }: Props) {
  const pathname = usePathname();

  // zobraz jen na /chat (domov konverzací)
  if (pathname !== "/chat") return null;

  return (
    <button
      aria-label={label}
      title={label}
      onClick={onClick}
      className={[
        // pozice + safe area
        "fixed right-4 bottom-4 md:right-6 md:bottom-6",
        "pb-[env(safe-area-inset-bottom)]",
        // vzhled
        "h-14 w-14 rounded-full grid place-items-center",
        "bg-[#E7006F] text-black shadow-xl",
        "ring-1 ring-[#E7006F]/50",
        // interakce
        "transition-transform duration-150 ease-out",
        "hover:scale-105 active:scale-95",
        "focus:outline-none focus-visible:ring-2 focus-visible:ring-white/80",
        "z-50",
      ].join(" ")}
    >
      <Pencil className="h-6 w-6" />
    </button>
  );
}
