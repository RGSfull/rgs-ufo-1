// pages/api/socket.ts
// Ensure this route runs on Node runtime
export const runtime = "nodejs";
import type { NextApiRequest, NextApiResponse } from "next";
import { Server } from "socket.io";
import { randomUUID } from "crypto";
import { getServerSession } from "next-auth";
import { authOptionsApi } from "@/lib/auth-options.api";
import { prisma } from "@/lib/db";
import { dmRoomId } from "@/lib/room";

export const config = {
  api: {
    bodyParser: false,
  },
};

type SocketServerWithIO = NextApiResponse & { socket: any } & {
  socket: { server: { io?: Server } };
};

export default function handler(req: NextApiRequest, res: SocketServerWithIO) {
  if (!res.socket.server.io) {
    const io = new Server(res.socket.server, {
      path: "/api/socket",
      cors: { origin: "*" },
      transports: ["websocket", "polling"], // fallback for flaky networks / CF
      pingInterval: 25000,
      pingTimeout: 60000,
      allowEIO3: true,
    });
    res.socket.server.io = io;
    // Expose globally for App Router API routes to emit events
    try { (globalThis as any).io = io; } catch {}

  io.on("connection", (socket) => {
      console.log("🔌 client connected", socket.id);

      socket.on("join", (roomId: string) => {
        socket.join(roomId);
        console.log(`${socket.id} joined ${roomId}`);
      });

      socket.on("leave", (roomId: string) => {
        socket.leave(roomId);
      });

      socket.on("message:send", async (roomId: string, payload: { id?: string; text: string; nonce?: string; createdAt?: number; expiresAt?: string | null; authorId?: string; parent?: any; reactions?: any[]; receipts?: any[] }) => {
        try {
          console.log("[socket] message:send", { roomId, id: payload.id, nonce: payload.nonce, textLen: payload.text?.length });
          const reqAny = socket.request as any;
          let authorId = "unknown" as string;
          try {
            const session: any = await getServerSession(reqAny, res as any, authOptionsApi as any);
            authorId = session?.user?.id ?? session?.user?.email ?? "unknown";
          } catch {}
          // Prefer explicit authorId from client payload (already persisted server-side), fallback to session-derived
          if (payload?.authorId) authorId = payload.authorId;
          const msg: any = {
            id: payload.id ?? randomUUID(),
            authorId,
            text: payload.text,
            createdAt: payload.createdAt ?? Date.now(),
            nonce: payload.nonce,
            expiresAt: payload.expiresAt ?? null,
          };
          // Přenést bohatá data, pokud jsou v payloadu k dispozici (pro okamžitý plný render u obou stran)
          if ((payload as any).parent) msg.parent = (payload as any).parent;
          if (Array.isArray((payload as any).reactions)) msg.reactions = (payload as any).reactions;
          if (Array.isArray((payload as any).receipts)) msg.receipts = (payload as any).receipts;
          // Bridge dm:<threadId> -> dm:<a>:<b> pro kompatibilitu s legacy klienty
          let broadcaster = io.to(roomId);
          let parsedThreadId: string | null = null;
          if (typeof roomId === 'string' && roomId.startsWith('dm:')) {
            const parts = roomId.split(':');
            if (parts.length === 2) {
              const threadId = parts[1];
              msg.threadId = threadId;
              parsedThreadId = threadId;
              try {
                const t: any = await (prisma as any).dmThread.findUnique({ where: { id: threadId }, select: { aUserId: true, bUserId: true } });
                if (t?.aUserId && t?.bUserId) {
                  const legacy = dmRoomId(t.aUserId, t.bUserId);
                  if (legacy !== roomId) broadcaster = broadcaster.to(legacy);
                }
              } catch {}
            }
          }
          console.log("[socket] emit message:new to", roomId);
          broadcaster.emit("message:new", { threadId: parsedThreadId ?? (msg as any).threadId, message: msg });
          // Notifikace pro domovskou stránku: přepočítejte /api/conversations
          try { io.emit("conversations:update", { threadId: parsedThreadId ?? undefined }); } catch {}
        } catch (e) {
          console.error("message:send failed", e);
        }
      });

      // Re-broadcast edit to room (client-side hint after successful API call)
      socket.on("message:edit", async (roomId: string, evt: { id: string; content: string; editedAt?: string | Date }) => {
        try {
          let broadcaster = io.to(roomId);
          let threadId: string | undefined;
          if (typeof roomId === 'string' && roomId.startsWith('dm:')) {
            const parts = roomId.split(':');
            if (parts.length === 2) threadId = parts[1];
          }
          broadcaster.emit("message:edit", { threadId, id: evt.id, content: evt.content, editedAt: evt.editedAt ?? new Date() });
        } catch (e) { console.error("message:edit rebroadcast failed", e); }
      });

      // Re-broadcast delete to room
      socket.on("message:delete", async (roomId: string, evt: { id: string }) => {
        try {
          let broadcaster = io.to(roomId);
          let threadId: string | undefined;
          if (typeof roomId === 'string' && roomId.startsWith('dm:')) {
            const parts = roomId.split(':');
            if (parts.length === 2) threadId = parts[1];
          }
          broadcaster.emit("message:delete", { threadId, id: evt.id });
          try { io.emit("conversations:update", { threadId }); } catch {}
        } catch (e) { console.error("message:delete rebroadcast failed", e); }
      });

      // Re-broadcast react to room
      socket.on("message:react", async (roomId: string, evt: { messageId: string; emoji: string; by: string; on: boolean }) => {
        try {
          let broadcaster = io.to(roomId);
          let threadId: string | undefined;
          if (typeof roomId === 'string' && roomId.startsWith('dm:')) {
            const parts = roomId.split(':');
            if (parts.length === 2) threadId = parts[1];
          }
          broadcaster.emit("message:react", { threadId, ...evt });
        } catch (e) { console.error("message:react rebroadcast failed", e); }
      });

      // Broadcast změny TTL do celé místnosti
      socket.on("ttl:broadcast", async (roomId: string, seconds: number | null) => {
        try {
          let broadcaster = io.to(roomId);
          if (typeof roomId === 'string' && roomId.startsWith('dm:')) {
            const parts = roomId.split(':');
            if (parts.length === 2) {
              const threadId = parts[1];
              try {
                const t: any = await (prisma as any).dmThread.findUnique({ where: { id: threadId }, select: { aUserId: true, bUserId: true } });
                if (t?.aUserId && t?.bUserId) {
                  const legacy = dmRoomId(t.aUserId, t.bUserId);
                  if (legacy !== roomId) broadcaster = broadcaster.to(legacy);
                }
              } catch {}
            }
          }
          console.log("emit ttl:update to", roomId);
          broadcaster.emit("ttl:update", seconds);
        } catch (e) {
          console.error("ttl:broadcast failed", e);
        }
      });

      socket.on("disconnect", () => {
        console.log("❌", socket.id, "disconnected");
      });
    });
  }

  res.end();
}
