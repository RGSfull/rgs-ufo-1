import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"

// Chraň vše kromě login/register a veřejných assetů.
// Uprav si podle reálných cest v app/…
export const config = {
  matcher: [
    "/((?!api/auth|login|register|_next|favicon.ico|public).*)"
  ]
}

export function middleware(req: NextRequest) {
  // Tady můžeš načíst session z cookies/headeru.
  // Placeholder: pokud jde uživatel na /settings a není "auth" cookie, pošli ho na /login.
  const isAuthed = req.cookies.get("auth")?.value == "1"
  const url = req.nextUrl

  if (!isAuthed && url.pathname.startsWith("/settings")) {
    const next = url.clone()
    next.pathname = "/login"
    return NextResponse.redirect(next)
  }

  return NextResponse.next()
}
