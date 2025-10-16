// lib/socket.ts
// ───────────────────────────────────────────────
// 🌐 Stable Socket.IO client for RGS Circle
// - Path musí odpovídat serveru: /api/socket/
// - Cloudflare proxy + cookies (NextAuth session)
// - Ruční připojení, bezpečné reconnecty
// - Hot reload-safe, bez ghost připojení
// ───────────────────────────────────────────────

import { io, Socket } from "socket.io-client";

// Zjisti base URL
const baseURL =
  process.env.NEXT_PUBLIC_APP_URL ||
  (typeof window !== "undefined" ? window.location.origin : "https://app.rgscircle.org");

// Vytvoř jedinou instanci (prevent double connections při hot reloadu)
let _socket: Socket | null = null;

export function getSocket(): Socket {
  if (!_socket) {
    _socket = io(baseURL, {
      path: "/api/socket/",           // musí odpovídat serveru (s trailing slash)
      transports: ["websocket"],      // čistý WebSocket; CF proxy to zvládá
      withCredentials: true,          // posílá cookies (NextAuth JWT session)
      autoConnect: false,             // připojuje se ručně (po loginu)
      reconnection: true,
      reconnectionAttempts: Infinity, // nekonečné pokusy
      reconnectionDelay: 750,
      reconnectionDelayMax: 4000,
      timeout: 20000,                 // 20 s connect timeout
    });

    // Základní logy pro ladění
    _socket.on("connect", () => {
      console.log("🔌 Connected to socket:", _socket?.id);
    });

    _socket.on("disconnect", (reason) => {
      console.warn("❌ Disconnected:", reason);
    });

    _socket.on("connect_error", (err) => {
      console.error("⚠️ Socket connection error:", err.message);
    });
  }

  return _socket;
}

// Helper pro připojení
export function connectSocket() {
  const socket = getSocket();
  if (!socket.connected) {
    socket.connect();
  }
  return socket;
}

// Helper pro odpojení
export function disconnectSocket() {
  if (_socket?.connected) {
    _socket.disconnect();
  }
}

// Reset (např. při logoutu)
export function resetSocket() {
  if (_socket) {
    try {
      _socket.removeAllListeners();
      _socket.disconnect();
    } catch {}
    _socket = null;
  }
}

// Přímý export instance (jen pro čtení)
export const socket = getSocket();
