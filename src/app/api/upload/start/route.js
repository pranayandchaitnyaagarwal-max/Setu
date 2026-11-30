import { NextResponse } from 'next/server'
import { getSessionIdentity } from '@/lib/session'
import { enforceRateLimit } from '@/lib/rateLimit'

export const dynamic = 'force-dynamic'

// Begin a chunked attachment upload. Returns an id the client must pass to
// /api/upload/chunk with each consecutive slice, then /api/upload/finish.
export async function POST(req) {
  const limited = enforceRateLimit(req, { key: 'upload-start', limit: 20, windowMs: 60_000 })
  if (limited) return limited
  const actor = await getSessionIdentity()
  if (!actor?.id) {
    return NextResponse.json({ error: 'Sign in to upload files.' }, { status: 401 })
  }
  const { startChunkedUpload } = await import('@/lib/community')
  const uploadId = await startChunkedUpload(actor.id)
  if (!uploadId) {
    return NextResponse.json({ error: 'Uploads are unavailable right now. Try again in a moment.' }, { status: 503 })
  }
  return NextResponse.json({ uploadId })
}