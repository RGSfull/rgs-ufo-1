import { describe, it, beforeEach, afterEach, expect, vi } from "vitest";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { io as Client, type Socket } from "socket.io-client";
import handler from "@/app/api/socket/socket";

vi.mock("next-auth", () => {
  return {
    getServerSession: vi.fn(async (req: any) => {
      const userId = req?.headers?.["x-user"];
      if (!userId) return { user: null };
      return {
        user: {
          id: String(userId),
          email: `${userId}@test.local`,
        },
      };
    }),
  };
});

// re-export untouched auth options (no mocking needed)

function connectClient(port: number, userId: string) {
  return new Promise<Socket>((resolve, reject) => {
    const socket = Client(`http://localhost:${port}`, {
      path: "/api/socket",
      transports: ["websocket"],
      extraHeaders: {
        "x-user": userId,
      },
    });
    socket.once("connect", () => resolve(socket));
    socket.once("connect_error", (err) => reject(err));
  });
}

describe("Socket chat propagation", () => {
  let httpServer: ReturnType<typeof createServer>;
  let port: number;
  let ioServer: any;

  beforeEach(async () => {
    httpServer = createServer();
    const res: any = {
      socket: { server: httpServer },
      end: () => {},
    };
    await handler({} as any, res);
    ioServer = res.socket.server.io;
    await new Promise<void>((resolve) => {
      httpServer.listen(0, () => {
        port = (httpServer.address() as AddressInfo).port;
        resolve();
      });
    });
  });

  afterEach(async () => {
    await new Promise<void>((resolve) => ioServer.close(() => resolve()));
    await new Promise<void>((resolve) => httpServer.close(() => resolve()));
  });

  it("broadcasts message with server-derived author", async () => {
  const roomId = "conversation-123";
    const [a, b] = await Promise.all([
      connectClient(port, "user-a"),
      connectClient(port, "user-b"),
    ]);

  a.emit("join", roomId);
  b.emit("join", roomId);
  await new Promise((resolve) => setTimeout(resolve, 30));

    const received = new Promise<any>((resolve) => {
      b.once("message:new", (msg) => resolve(msg));
    });

    a.emit("message:send", roomId, { text: "ahoj" });

    const msg = await received;
    expect(msg.text).toBe("ahoj");
    expect(msg.authorId).toBe("user-a");

    a.disconnect();
    b.disconnect();
  });

  it("handles reciprocal messages", async () => {
  const roomId = "conversation-123";
    const [a, b] = await Promise.all([
      connectClient(port, "user-a"),
      connectClient(port, "user-b"),
    ]);

  a.emit("join", roomId);
  b.emit("join", roomId);
  await new Promise((resolve) => setTimeout(resolve, 30));

    const toA = new Promise<any>((resolve) => {
      a.once("message:new", (msg) => resolve(msg));
    });

    b.emit("message:send", roomId, { text: "nazdar" });

    const msg = await toA;
    expect(msg.text).toBe("nazdar");
    expect(msg.authorId).toBe("user-b");

    a.disconnect();
    b.disconnect();
  });
});
