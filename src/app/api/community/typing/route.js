import { NextResponse } from 'next/server'
import { enforceRateLimit } from '@/lib/rateLimit'
import { getSessionIdentity } from '@/lib/session'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'
export const preferredRegion = ['bom1', 'sin1', 'iad1']

export async function POST(req) {
  const limited = enforceRateLimit(req, { key: 'community-typing', limit: 120, windowMs: 60_000 })
  if (limited) return limited
  const actor = await getSessionIdentity()
  if (!actor?.id) {
    return NextResponse.json({ error: 'Sign in to use live presence.' }, { status: 401 })
  }
  let body = {}
  try { body = await req.json() } catch { }
  const category = String(body.category || '').trim()
  const typing = body.typing === true
  if (!category) {
    return NextResponse.json({ error: 'Category is required.' }, { status: 400 })
  }
  const { getChatName, setTyping } = await import('@/lib/community')
  const displayName = (await getChatName(actor.id)) || actor.name || 'Anonymous'
  await setTyping(category, { id: actor.id, name: displayName }, typing)
  return NextResponse.json({ ok: true })
}