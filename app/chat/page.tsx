// app/chat/page.tsx
import { Suspense } from "react";
import ChatHomePage from "./ChatHomePage";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default function ChatPage() {
  return (
    <Suspense fallback={<div className="p-4 text-sm opacity-70">Načítám chaty…</div>}>
      <ChatHomePage />
    </Suspense>
  );
}
