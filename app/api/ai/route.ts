// app/api/ai/route.ts
import { json, requireSession, ApiError } from '@/lib/guard'

const BASE = process.env.AI_BASE_URL // např. http://127.0.0.1:1234/v1
const KEY = process.env.AI_API_KEY || ''

export async function POST(req: Request) {
  try {
    await requireSession()
    const { messages } = (await req.json().catch(()=>({}))) as {
      messages?: { role:'user'|'assistant'|'system'; content:string }[]
    }
    if (!messages?.length) throw new ApiError(400, 'Missing messages')

    // fallback: když není BASE, dříve posíláme Echo
    if (!BASE) {
      const last = messages[messages.length-1]?.content || ''
      return json({ reply: `Echo: ${last}` })
    }

    const res = await fetch(`${BASE}/chat/completions`.replace(/\/+$/, ''), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(KEY ? { 'Authorization': `Bearer ${KEY}` } : {}),
      },
      body: JSON.stringify({
        // model název podle tvého serveru (LM Studio: třeba "gpt-4o-mini-compat", Ollama: "mistral:latest" přes compat)
        model: process.env.AI_MODEL || 'gpt-3.5-turbo',
        messages,
        temperature: 0.4,
      }),
    })

    if (!res.ok) {
      const t = await res.text().catch(()=> '')
      return json({ error: `LLM error: ${t}` }, { status: 502 })
    }
    const data = await res.json().catch(()=> ({}))
    const reply = data?.choices?.[0]?.message?.content ?? '(no output)'
    return json({ reply })
  } catch (e) {
    if (e instanceof ApiError) return json({ error:e.message }, { status:e.status })
    return json({ error:'Internal error' }, { status:500 })
  }
}