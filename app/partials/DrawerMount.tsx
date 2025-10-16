"use client";
import { usePathname } from "next/navigation";
import { useMenu } from "@/app/providers/MenuProvider";
import SideDrawer from "@/app/components/layout/SideDrawer";

export default function DrawerMount() {
  const { isOpen, close } = useMenu();
  const pathname = usePathname();
  if (!pathname?.startsWith("/chat")) return null;
  return <SideDrawer open={isOpen} onClose={close} />;
}
