import { io } from "socket.io-client";

// Client socket with sane reconnection options and polling fallback.
// This helps survive origin restarts (dev server reloads) and flaky tunnels.
export const socket = io(undefined, {
  path: "/api/socket",
  transports: ["websocket", "polling"], // allow polling fallback
  autoConnect: false,
  reconnection: true,
  reconnectionAttempts: Infinity,
  reconnectionDelay: 500,
  reconnectionDelayMax: 5000,
  timeout: 20000, // connect timeout
  upgrade: true,
});
