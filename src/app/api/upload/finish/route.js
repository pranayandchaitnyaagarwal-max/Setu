import { NextResponse } from 'next/server'
import { getSessionIdentity } from '@/lib/session'
import { enforceRateLimit } from '@/lib/rateLimit'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

// Reassemble a chunked upload into a staged attachment. The finished data URL
// is scanned before it is accepted, then held in a ChatAttachment row that the
// message POST (POST /api/community with `attachmentId`) consumes once.
export async function POST(req) {
  const limited = enforceRateLimit(req, { key: 'upload-finish', limit: 20, windowMs: 60_000 })
  if (limited) return limited
  const actor = await getSessionIdentity()
  if (!actor?.id) {
    return NextResponse.json({ error: 'Sign in to upload files.' }, { status: 401 })
  }
  let body = {}
  try { body = await req.json() } catch { return NextResponse.json({ error: 'Invalid request.' }, { status: 400 }) }

  const uploadId = String(body.uploadId || '').trim()
  const mime = String(body.mime || 'image/jpeg').slice(0, 60)
  const name = String(body.name || '').slice(0, 80)
  if (!uploadId) return NextResponse.json({ error: 'Missing upload id.' }, { status: 400 })

  const { finishChunkedUpload } = await import('@/lib/community')
  const staged = await finishChunkedUpload(uploadId, actor.id, mime, name)
  if (!staged) {
    return NextResponse.json({ error: 'Could not finalise the upload.' }, { status: 400 })
  }

  // Take the assembled data once and scan it exactly like an inline attachment.
  const { peekChatAttachment } = await import('@/lib/community')
  const taken = await peekChatAttachment(staged.attachmentId, actor.id)
  if (!taken) {
    return NextResponse.json({ error: 'Could not read the uploaded file.' }, { status: 500 })
  }

  const { scanAttachment } = await import('@/lib/scan')
  const scan = await scanAttachment(taken.data)
  if (!scan.safe) {
    const { addStrike } = await import('@/lib/strikes')
    const strike = await addStrike(actor.id, scan.verdict || 'malicious file', actor.name)
    const msg = strike.banned
      ? 'Your account has been permanently banned for uploading malicious files.'
      : `The file was blocked as suspicious. This is strike ${strike.strikeCount} of 3.`
    return NextResponse.json({ error: msg }, { status: 403 })
  }

  return NextResponse.json({ ok: true, attachmentId: staged.attachmentId, size: staged.size })
}