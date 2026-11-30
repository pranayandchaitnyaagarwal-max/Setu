import { NextResponse } from 'next/server'
import { enforceRateLimit } from '@/lib/rateLimit'
import { getSessionIdentity } from '@/lib/session'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'
export const preferredRegion = ['bom1', 'sin1', 'iad1']

export async function POST(req) {
  const limited = enforceRateLimit(req, { key: 'community-reaction', limit: 30, windowMs: 60_000 })
  if (limited) return limited
  const actor = await getSessionIdentity()
  if (!actor?.id) {
    return NextResponse.json({ error: 'Sign in to react.' }, { status: 401 })
  }
  let body = {}
  try { body = await req.json() } catch { }
  const category = String(body.category || '').trim()
  const id = String(body.id || '').trim()
  const emoji = String(body.emoji || '').trim()
  if (!category || !id || !emoji) {
    return NextResponse.json({ error: 'Category, message id and emoji are required.' }, { status: 400 })
  }
  const { toggleReaction } = await import('@/lib/community')
  const ok = await toggleReaction(category, id, emoji, { id: actor.id, name: actor.name || 'Anonymous' })
  if (!ok) {
    return NextResponse.json({ error: 'That reaction is not allowed.' }, { status: 400 })
  }
  return NextResponse.json({ ok: true })
}