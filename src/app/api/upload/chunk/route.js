import { NextResponse } from 'next/server'
import { getSessionIdentity } from '@/lib/session'
import { enforceRateLimit } from '@/lib/rateLimit'

export const dynamic = 'force-dynamic'

// Upload one piece of a chunked file. The `uploadId` is bound to the signed-in
// citizen server-side, so nobody can append to someone else's upload.
const CHUNK_B64_MAX = 4_000_000 // ~3 MB file per request (safe under body limits)

export async function POST(req) {
  const limited = enforceRateLimit(req, { key: 'upload-chunk', limit: 400, windowMs: 60_000 })
  if (limited) return limited
  const actor = await getSessionIdentity()
  if (!actor?.id) {
    return NextResponse.json({ error: 'Sign in to upload files.' }, { status: 401 })
  }
  let body = {}
  try { body = await req.json() } catch { return NextResponse.json({ error: 'Invalid request.' }, { status: 400 }) }

  const uploadId = String(body.uploadId || '').trim()
  const idx = Number(body.idx)
  const data = typeof body.data === 'string' ? body.data : ''
  if (!uploadId || !Number.isInteger(idx) || idx < 0 || !data || !/^[A-Za-z0-9+/=\s]+$/.test(data)) {
    return NextResponse.json({ error: 'Bad chunk.' }, { status: 400 })
  }
  if (data.length > CHUNK_B64_MAX) {
    return NextResponse.json({ error: 'Chunk too large.' }, { status: 413 })
  }

  const { storeChunk } = await import('@/lib/community')
  const ok = await storeChunk(uploadId, actor.id, idx, data)
  if (!ok) {
    return NextResponse.json(
      { error: 'Upload failed — chunk out of order or the file is over the 1 GB limit.' },
      { status: 400 }
    )
  }
  return NextResponse.json({ ok: true })
}