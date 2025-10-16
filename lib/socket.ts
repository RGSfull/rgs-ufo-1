// lib/socket.ts
import { io, Socket } from "socket.io-client";

declare global {
  // aby HMR nevytvářelo víc instancí
  // eslint-disable-next-line no-var
  var __ufo_socket__: Socket | undefined;
}

export const socket =
  globalThis.__ufo_socket__ ??
  io("/api/socket", {
    path: "/api/socket",
    autoConnect: false, // připojujeme ručně v efektu
    transports: ["websocket"], // můžeš přidat "polling" pokud chceš fallback
  });

if (typeof window !== "undefined") {
  globalThis.__ufo_socket__ = socket;
}
