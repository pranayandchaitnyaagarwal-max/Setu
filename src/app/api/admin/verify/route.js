import { NextResponse } from 'next/server'
import { isAdminKey } from '@/lib/adminAccess'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

export async function POST(req) {
  let body = {}
  try {
    body = await req.json()
  } catch { }
  if (!isAdminKey(String(body.password || ''))) {
    return NextResponse.json({ ok: false }, { status: 401 })
  }
  return NextResponse.json({ ok: true })
}