import { NextResponse } from 'next/server'
import { enforceRateLimit } from '@/lib/rateLimit'
import { getSessionIdentity } from '@/lib/session'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'
export const preferredRegion = ['bom1', 'sin1', 'iad1']

const REASONS = new Set(['spam', 'abusive', 'inappropriate', 'dangerous', 'other'])

export async function POST(req) {
  const limited = enforceRateLimit(req, { key: 'community-report', limit: 15, windowMs: 60_000 })
  if (limited) return limited
  const actor = await getSessionIdentity()
  if (!actor?.id) {
    return NextResponse.json({ error: 'Sign in to report a message.' }, { status: 401 })
  }
  let body = {}
  try { body = await req.json() } catch { }
  const targetId = String(body.targetId || '').trim().slice(0, 120)
  const messageId = String(body.messageId || '').trim().slice(0, 120)
  const reason = String(body.reason || 'other').trim().toLowerCase()
  if (!targetId || !REASONS.has(reason)) {
    return NextResponse.json({ error: 'A target and a valid report reason are required.' }, { status: 400 })
  }
  const { addChatReport } = await import('@/lib/community')
  const ok = await addChatReport(actor.id, targetId, messageId, reason)
  if (!ok) {
    return NextResponse.json({ error: 'Report storage is unavailable right now. Please try again in a moment.' }, { status: 503 })
  }
  return NextResponse.json({ ok: true, reported: true })
}