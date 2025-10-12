// app/api/upload/route.ts
import { json, requireSession, ApiError } from '@/lib/guard'
import { writeFile, mkdir } from 'fs/promises'
import { join } from 'path'

export async function POST(req: Request) {
  try {
    await requireSession()

    const form = await req.formData()
    const file = form.get('file') as File | null
    if (!file) throw new ApiError(400, 'Missing file')

    const arrayBuffer = await file.arrayBuffer()
    const buffer = Buffer.from(arrayBuffer)

    // vývojová cesta
    const uploadDir = join(process.cwd(), 'public', 'uploads')
    await mkdir(uploadDir, { recursive: true })

    // název souboru (unikátní)
    const filename = `${Date.now()}-${file.name.replace(/\s+/g, '_')}`
    const filePath = join(uploadDir, filename)

    // zapiš lokálně
    await writeFile(filePath, buffer)

    // URL pro prohlížeč
    const publicUrl = `/uploads/${filename}`

    return json({
      ok: true,
      url: publicUrl,
      mediaType: file.type,
      mediaSize: file.size,
    })
  } catch (e: any) {
    console.error('UPLOAD ERROR', e)
    if (e instanceof ApiError) return json({ error: e.message }, { status: e.status })
    return json({ error: 'Upload selhal' }, { status: 500 })
  }
}