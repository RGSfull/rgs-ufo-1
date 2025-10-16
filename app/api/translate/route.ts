// app/api/translate/route.ts
import { json, requireSessionJson, ApiError } from '@/lib/guard'

const BASE = (process.env.AI_BASE_URL || '').replace(/\/+$/, '')
const KEY  = process.env.AI_API_KEY || ''
const MODEL = process.env.AI_MODEL || 'gpt-3.5-turbo'

export async function POST(req: Request) {
  let fallback = ''
  try {
  await requireSessionJson()
    const rawBody = await req.json().catch(() => null)
    const { text, target } = (rawBody && typeof rawBody === 'object' ? rawBody : {}) as {
      text?: string
      target?: string
    }
  if (!text || !target) throw new ApiError(400, 'Missing text/target')

  fallback = text

  if (!BASE) return json({ translated: text }) // fallback

    const res = await fetch(`${BASE}/chat/completions`, {
      method:'POST',
      headers:{ 'Content-Type':'application/json', ...(KEY ? { 'Authorization': `Bearer ${KEY}` } : {}) },
      body: JSON.stringify({
        model: MODEL,
        messages: [
          { role:'system', content:`Translate exactly into ${target}. Keep emojis and markdown. Return only translation.` },
          { role:'user', content:text }
        ],
        temperature: 0.2
      })
    })
    if (!res.ok) return json({ translated: text })

    type LLMChoice = { message?: { content?: string } }
    type LLMResponse = { choices?: LLMChoice[] }

    const data = (await res.json().catch(() => null)) as LLMResponse | null
    return json({ translated: data?.choices?.[0]?.message?.content ?? text })
  } catch {
    return json({ translated: fallback })
  }
}