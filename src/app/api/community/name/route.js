import { NextResponse } from 'next/server'
import { getSessionIdentity } from '@/lib/session'
import { setChatName, getChatName } from '@/lib/community'
import { enforceRateLimit } from '@/lib/rateLimit'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'
export const preferredRegion = ['bom1', 'sin1', 'iad1']

async function moderate(name) {
  const { moderateAsync } = await import('@/lib/moderate')
  return (await moderateAsync(name)).ok
}

// Read the server-stored chat display name for the signed-in citizen.
export async function GET() {
  const actor = await getSessionIdentity()
  if (!actor?.id) {
    return NextResponse.json({ error: 'Sign in first.' }, { status: 401 })
  }
  const name = (await getChatName(actor.id)) || actor.name
  return NextResponse.json({ name })
}

// Set your own chat display name. Stored server-side keyed to the session id,
// so the name can be changed but never forged as someone else's.
export async function POST(req) {
  const limited = enforceRateLimit(req, { key: 'community-name', limit: 10, windowMs: 60_000 })
  if (limited) return limited

  const actor = await getSessionIdentity()
  if (!actor?.id) {
    return NextResponse.json({ error: 'Sign in first.' }, { status: 401 })
  }

  let body = {}
  try { body = await req.json() } catch { }
  let name = String(body.name || '').trim().slice(0, 40)
  if (!name) {
    return NextResponse.json({ error: 'Enter a display name.' }, { status: 400 })
  }
  if (name.toLowerCase() !== 'anonymous' && !(await moderate(name))) {
    return NextResponse.json(
      { error: 'Please choose a respectful display name.' },
      { status: 400 }
    )
  }

  const saved = await setChatName(actor.id, name)
  if (!saved) {
    return NextResponse.json({ error: 'Could not save the name.' }, { status: 500 })
  }
  return NextResponse.json({ ok: true, name: saved })
}