// middleware.ts
import { NextResponse, type NextRequest } from "next/server"
import { getToken } from "next-auth/jwt"

// ────────────────────────────────────────────────────────────
// ⚙️ Matcher – chráníme vše kromě veřejných cest a assetů
//   - necháváme projít: auth, socket, login/register, statiku, favicon/robots
//   - přidány app konkrétní výjimky: /public, /_next
// ────────────────────────────────────────────────────────────
export const config = {
  matcher: [
    // Pages & App routes (vše obecně)
    "/((?!api/auth|api/socket|login|register|_next|static|favicon.ico|robots.txt|sitemap.xml|.*\\.(?:png|jpg|jpeg|svg|ico|css|js|webp|avif|woff2?)|public).*)",
    // Konkrétní API, která chceme chránit (zkratka)
    "/api/messages",
    "/home",
    // Volitelně: pokud chceš chránit všechny /api/* kromě výjimek, můžeš přidat:
    // "/api/:path*",
  ],
}

// ────────────────────────────────────────────────────────────
// 🧰 Bezpečnostní hlavičky (Cloudflare-friendly)
//   - HSTS jen v produkci a na HTTPS
//   - CSP základ (uprav dle reálných zdrojů: fonts, analytics, S3, apod.)
//   - frame-ancestors: zakáže embedding mimo vlastní doménu
// ────────────────────────────────────────────────────────────
function withSecurityHeaders(req: NextRequest, res: NextResponse) {
  const isHTTPS =
    req.headers.get("x-forwarded-proto")?.includes("https") ||
    req.nextUrl.protocol === "https:"

  // Minimální CSP – přidej si cdn domény, stripe, sentry apod.
  const csp =
    "default-src 'self'; " +
    "script-src 'self' 'unsafe-inline' 'unsafe-eval'; " + // povol, pokud Next dev/analytics potřebují
    "style-src 'self' 'unsafe-inline'; " +
    "img-src 'self' data: blob:; " +
    "font-src 'self' data:; " +
    "connect-src 'self' https://app.rgscircle.org wss://app.rgscircle.org; " +
    "frame-ancestors 'self'; " +
    "upgrade-insecure-requests;"

  res.headers.set("Content-Security-Policy", csp)
  res.headers.set("X-Frame-Options", "SAMEORIGIN")
  res.headers.set("Referrer-Policy", "strict-origin-when-cross-origin")
  res.headers.set("X-Content-Type-Options", "nosniff")
  res.headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()")

  if (process.env.NODE_ENV === "production" && isHTTPS) {
    // 180 dní + preload, zahrne subdomény
    res.headers.set("Strict-Transport-Security", "max-age=15552000; includeSubDomains; preload")
  }

  return res
}

// ────────────────────────────────────────────────────────────
// 🚦 Middleware
// ────────────────────────────────────────────────────────────
export async function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl

  // 1) WebSocket endpointy – neřešit (CF + edge runtime to jinak rádo zabije)
  if (pathname.startsWith("/api/socket")) {
    return NextResponse.next()
  }

  // 2) Preflight – nikdy neblokovat
  if (req.method === "OPTIONS") {
    return NextResponse.next()
  }

  // 3) Přesměrování /home → /chat (SEO-friendly 308)
  if (pathname === "/home") {
    const url = req.nextUrl.clone()
    url.pathname = "/chat"
    const res = NextResponse.redirect(url, 308)
    return withSecurityHeaders(req, res)
  }

  // 4) Specifická API hygiene: /api/messages?peer => musí mít threadId
  if (pathname === "/api/messages") {
    const hasPeer = req.nextUrl.searchParams.has("peer")
    const hasThread = req.nextUrl.searchParams.has("threadId")
    if (hasPeer && !hasThread) {
      return NextResponse.json({ error: "Use threadId for DM" }, { status: 400 })
    }
  }

  // 5) Ochrana chráněných tras (příklad: /settings a cokoliv co projde matcherem)
  const isPage = !pathname.startsWith("/api/")
  const needsAuth =
    pathname.startsWith("/settings") ||
    // sem si můžeš přidat i další chráněné segmenty
    // pathname.startsWith("/chat") ||
    true // vše co prošlo matcherem chceme defaultně chránit

  if (needsAuth) {
    const token = await getToken({ req }) // vyžaduje NEXTAUTH_SECRET
    if (!token) {
      if (isPage) {
        // Pages: redirect na /login s návratem
        const login = req.nextUrl.clone()
        login.pathname = "/login"
        // zachovej návrat včetně query
        login.searchParams.set("callbackUrl", pathname + (search || ""))
        const res = NextResponse.redirect(login, 307) // 307 = zachová HTTP metodu
        return withSecurityHeaders(req, res)
      } else {
        // API: čistá 401 JSON
        return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 })
      }
    }
  }

  // 6) Security headers pro vše ostatní
  const res = NextResponse.next()
  return withSecurityHeaders(req, res)
}