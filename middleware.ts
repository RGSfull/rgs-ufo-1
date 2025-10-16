import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"
import { getToken } from "next-auth/jwt"

// Chraň vše kromě login/register a veřejných assetů.
// Uprav si podle reálných cest v app/…
export const config = {
  matcher: [
    // vynecháme /api/socket z řetězce ochrany — websockety musí obíhat middleware
    "/((?!api/auth|api/socket|login|register|_next|static|.*\\.(?:png|jpg|jpeg|svg|ico|css|js)|favicon.ico|public).*)",
    "/api/messages",
    "/home"
  ]
}

export async function middleware(req: NextRequest) {
  // ⛔ Pokud jde o websocket endpoint, nepouštěj další middleware logiku
  // (edge runtime / middleware může websocket požadavky ukončit). Jen pokračuj dál.
  if (req.nextUrl.pathname.startsWith("/api/socket")) {
    return NextResponse.next();
  }
  // Přesměruj starou domovskou stránku /home na /chat
  if (req.nextUrl.pathname === "/home") {
    const url = req.nextUrl.clone()
    url.pathname = "/chat"
    return NextResponse.redirect(url, 308)
  }
  if (req.nextUrl.pathname === "/api/messages") {
    // Zablokuj deprecated ?peer bez threadId pro DM
    const hasPeer = req.nextUrl.searchParams.has("peer")
    const hasThread = req.nextUrl.searchParams.has("threadId")
    if (hasPeer && !hasThread) {
      return NextResponse.json({ error: "Use threadId for DM" }, { status: 400 })
    }
  }
  // Ověření přihlášení přes NextAuth JWT (vyžaduje NEXTAUTH_SECRET)
  const url = req.nextUrl
  if (url.pathname.startsWith("/settings")) {
    const token = await getToken({ req })
    if (!token) {
      const login = url.clone()
      login.pathname = "/login"
      login.searchParams.set("callbackUrl", url.pathname + url.search)
      return NextResponse.redirect(login)
    }
  }

  return NextResponse.next()
}
