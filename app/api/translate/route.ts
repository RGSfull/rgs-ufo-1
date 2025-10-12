// app/api/translate/route.ts
import { json, requireSession, ApiError } from '@/lib/guard'

const BASE = process.env.AI_BASE_URL
const KEY = process.env.AI_API_KEY || ''

export async function POST(req: Request) {
  try {
    await requireSession()
    const { text, target } = (await req.json().catch(()=>({}))) as { text?:string; target?:string }
    if (!text || !target) throw new ApiError(400, 'Missing text/target')

    if (!BASE) return json({ translated: text }) // fallback

    const res = await fetch(`${BASE}/chat/completions`.replace(/\/+$/, ''), {
      method:'POST',
      headers:{
        'Content-Type':'application/json',
        ...(KEY ? { 'Authorization': `Bearer ${KEY}` } : {}),
      },
      body: JSON.stringify({
        model: process.env.AI_MODEL || 'gpt-3.5-turbo',
        messages: [
          { role:'system', content:`Translate the user's message into ${target}. Keep formatting and emojis. Return only translation.` },
          { role:'user', content: text }
        ],
        temperature: 0.2
      })
    })
    if (!res.ok) return json({ translated: text })

    const data = await res.json().catch(()=> ({}))
    const translated = data?.choices?.[0]?.message?.content ?? text
    return json({ translated })
  } catch (e) {
    if (e instanceof ApiError) return json({ error:e.message }, { status:e.status })
    return json({ error:'Internal error' }, { status:500 })
  }
}