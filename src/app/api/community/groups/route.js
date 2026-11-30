import { NextResponse } from 'next/server'
import { getSessionIdentity } from '@/lib/session'
import { listGroups, createGroup, getRecommended } from '@/lib/community'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'
export const preferredRegion = ['bom1', 'sin1', 'iad1']

export async function GET() {
  return NextResponse.json({ groups: await listGroups(), recommended: getRecommended() })
}

export async function POST(req) {
  let body = {}
  try {
    body = await req.json()
  } catch { }

  const name = String(body.name || '').trim()
  if (!name) {
    return NextResponse.json({ error: 'Group name is required.' }, { status: 400 })
  }

  // Group creation needs a signed-in user so the creator is recorded
  // truthfully (instead of trusting a client-supplied display name).
  const actor = await getSessionIdentity()
  if (!actor?.id || !actor?.name) {
    return NextResponse.json({ error: 'Sign in to create a community.' }, { status: 401 })
  }

  const { moderateAsync } = await import('@/lib/moderate')
  if (!(await moderateAsync(name)).ok) {
    return NextResponse.json(
      { error: 'That name could not be used. Please choose a respectful community name.' },
      { status: 400 }
    )
  }

  const group = await createGroup(name, actor.name, actor.id)
  if (!group) {
    return NextResponse.json({ error: 'Could not create group.' }, { status: 500 })
  }
  return NextResponse.json({ ok: true, group })
}
