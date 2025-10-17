// lib/socket.ts
import { io, Socket } from "socket.io-client";

// určí endpoint podle prostředí
const baseURL =
  process.env.NEXT_PUBLIC_APP_URL ||
  (typeof window !== "undefined"
    ? window.location.origin
    : "https://app.rgscircle.org");

// Konfigurace pro stabilní spojení přes Cloudflare proxy
export const socket: Socket = io(baseURL, {
  path: "/api/socket/",        // musí odpovídat serveru
  transports: ["websocket"],   // přímo WS, bez polling
  withCredentials: true,       // cookies => session
  autoConnect: false,          // ručně připojit při loginu
  reconnection: true,
  reconnectionAttempts: Infinity,
  reconnectionDelay: 750,
  reconnectionDelayMax: 4000,
  timeout: 20000,
});

// Helpery pro snadné ovládání
export function connectSocket() {
  if (!socket.connected) {
    socket.connect();
  }
}

export function disconnectSocket() {
  if (socket.connected) {
    socket.disconnect();
  }
}