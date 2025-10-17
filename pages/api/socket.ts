// app/api/socket/route.ts
// ────────────────────────────────────────────────────────────
// 🛰 SAFE SOCKET ROUTE (App Router Gateway)
// Slouží jako bezpečnostní brána / healthcheck endpoint.
// Skutečný WebSocket server běží v pages/api/socket.ts (path: /api/socket/)
// ────────────────────────────────────────────────────────────

import { NextResponse, type NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// ────────────────────────────────────────────────────────────
// 🧱 SECURITY HEADERS (HSTS, CSP, Referrer, Permissions)
// ────────────────────────────────────────────────────────────
function withSecurityHeaders(req: NextRequest, res: NextResponse) {
  const isHTTPS =
    req.headers.get("x-forwarded-proto")?.includes("https") ||
    req.nextUrl.protocol === "https:";

  const csp =
    "default-src 'self'; " +
    "script-src 'self' 'unsafe-inline' 'unsafe-eval'; " +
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
// 🔍 GET → AUTH + HEALTHCHECK
// - Pokud přijde WS upgrade → odpoví 426 (Upgrade Required)
// - Pokud běžný GET → vyžaduje JWT (NextAuth session)
// - Vrací JSON s potvrzením dostupnosti
// ────────────────────────────────────────────────────────────
export async function GET(req: NextRequest) {
  const upgrade = req.headers.get("upgrade")?.toLowerCase();

  if (upgrade === "websocket") {
    const res = new NextResponse("WebSocket upgrade handled at /api/socket/", {
      status: 426,
    });
    return withSecurityHeaders(req, res);
  }

  const token = await getToken({ req });
  if (!token) {
    const res = NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
    return withSecurityHeaders(req, res);
  }

  const res = NextResponse.json(
    { ok: true, hint: "WebSocket server active at /api/socket/" },
    { status: 200 }
  );
  return withSecurityHeaders(req, res);
}

// ────────────────────────────────────────────────────────────
// 🧊 POST → warm-up / metric ping
// - Jen pro přihlášené uživatele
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
// ⛔ Unsupported Methods
// ────────────────────────────────────────────────────────────
export async function PUT(req: NextRequest) {
  const res = new NextResponse("Method Not Allowed", { status: 405 });
  return withSecurityHeaders(req, res);
}

export async function DELETE(req: NextRequest) {
  const res = new NextResponse("Method Not Allowed", { status: 405 });
  return withSecurityHeaders(req, res);
}

export async function PATCH(req: NextRequest) {
  const res = new NextResponse("Method Not Allowed", { status: 405 });
  return withSecurityHeaders(req, res);
}