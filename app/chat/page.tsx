// app/chat/page.tsx
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const revalidate = 0;
export const fetchCache = "force-no-store";

import ClientChatHome from "./ClientChatHome";

export default function Page() {
  // Žádná data tady netaháme – jen pustíme klientskou část
  return <ClientChatHome />;
}