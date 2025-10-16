
export const runtime = "nodejs";

type Msg = { role: "system" | "user" | "assistant"; content: string };

export async function POST(req: Request) {
  try {
    const { messages = [] } = (await req.json()) as { messages: Msg[] };
    const last = Array.isArray(messages) && messages.length ? messages[messages.length - 1] : null;
    const userText = last?.role === "user" ? last.content : "";

    const now = new Date().toLocaleString("cs-CZ");
    const reply = userText?.trim()
      ? `🔧 Zpracováno (${now}): ${userText}`
      : "Řekni mi přesně, co řešíme (kód, chyba, plán, časovač…).";

    return Response.json({ reply });
  } catch (e: any) {
    return Response.json({ error: e?.message || "parser error" }, { status: 400 });
  }
}