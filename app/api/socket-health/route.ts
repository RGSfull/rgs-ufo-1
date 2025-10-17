// app/api/socket-health/route.ts
// ────────────────────────────────────────────────────────────
// 🔒 SAFE HEALTHCHECK for Socket stack (App Router)
// - Ověří přihlášení přes NextAuth JWT (getToken)
// - Přidá bezpečnostní hlavičky (CSP, HSTS, nosniff, atd.)
// - Nesahá na WebSocket upgrade (ten patří na /api/socket/ v Pages Routeru)
// ────────────────────────────────────────────────────────────

import { NextResponse, type NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// ────────────────────────────────────────────────────────────
// Security headers (Cloudflare-friendly; uprav dle svých zdrojů)
// ────────────────────────────────────────────────────────────
function withSecurityHeaders(req: NextRequest, res: NextResponse) {
  const isHTTPS =
    req.headers.get("x-forwarded-proto")?.includes("https") ||
    req.nextUrl.protocol === "https:";

  const csp =
    "default-src 'self'; " +
    "script-src 'self' 'unsafe-inline' 'unsafe-eval'; " + // uprav dle potřeb (např. vypni 'unsafe-eval' v prod)
    "style-src 'self' 'unsafe-inline'; " +
    "img-src 'self' data: blob:; " +
    "font-src 'self' data:; " +
    "connect-src 'self' https://app.rgscircle.org wss://app.rgscircle.org; " +
    "frame-ancestors 'self'; " +
    "upgrade-insecure-requests;";

  res.headers.set("Content-Security-Policy", csp);
  res.headers.set("X-Frame-Options", "SAMEORIGIN");
  res.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  res.headers.set("X-Content-Type-Options", "nosniff");
  res.headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");

  if (process.env.NODE_ENV === "production" && isHTTPS) {
    res.headers.set(
      "Strict-Transport-Security",
      "max-age=15552000; includeSubDomains; preload"
    );
  }

  return res;
}

// ────────────────────────────────────────────────────────────
// GET → Authenticated healthcheck
// - Vrací 401 bez session
// - 200 s { ok: true } při validní JWT
// ────────────────────────────────────────────────────────────
export async function GET(req: NextRequest) {
  const token = await getToken({ req });
  if (!token) {
    const res = NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
    return withSecurityHeaders(req, res);
  }

  const res = NextResponse.json(
    { ok: true, hint: "WebSocket server is at /api/socket/" },
    { status: 200 }
  );
  return withSecurityHeaders(req, res);
}

// ────────────────────────────────────────────────────────────
// POST → Warm-up / metric ping (také vyžaduje session)
// ────────────────────────────────────────────────────────────
export async function POST(req: NextRequest) {
  const token = await getToken({ req });
  if (!token) {
    const res = NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
    return withSecurityHeaders(req, res);
  }

  const res = NextResponse.json(
    { ok: true, message: "Warm-up acknowledged" },
    { status: 200 }
  );
  return withSecurityHeaders(req, res);
}

// ────────────────────────────────────────────────────────────
// Ostatní metody → 405
// ────────────────────────────────────────────────────────────
export async function PUT() {
  return new NextResponse("Method Not Allowed", { status: 405 });
}
export async function PATCH() {
  return new NextResponse("Method Not Allowed", { status: 405 });
}
export async function DELETE() {
  return new NextResponse("Method Not Allowed", { status: 405 });
}