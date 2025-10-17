import { describe, it, expect } from "vitest";

// Tyto testy předpokládají běžící dev server na :3000.
// Ve výchozím stavu označeno jako skip, aby nepadaly v CI bez serveru.

describe.skip("CORE messaging never regresses", () => {
  async function send(toUserId: string, content: string) {
    const r = await fetch("http://localhost:3000/api/messages", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ toUserId, content }),
    });
    return { status: r.status, json: await r.json() };
  }

  async function list(threadId: string) {
    const r = await fetch(`http://localhost:3000/api/messages?threadId=${encodeURIComponent(threadId)}`);
    return { status: r.status, json: await r.json() };
  }

  it("sends and reads back", async () => {
    const a = await send("userB", "ping");
    expect(a.status).toBe(201);
    const t = a.json.threadId;
    expect(typeof t).toBe("string");
    const b = await list(t);
    expect(b.status).toBe(200);
    const last = b.json.items.at(-1);
    expect(last?.text ?? last?.content).toBe("ping");
  });
});
