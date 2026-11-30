import { NextResponse } from 'next/server'
import { getPrisma } from '@/lib/prisma'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'
export const preferredRegion = ['bom1', 'sin1', 'iad1']

export async function GET(req) {
  const auth = req.headers.get('authorization') || ''
  const secret = process.env.CRON_SECRET
  if (secret && auth !== `Bearer ${secret}`) {
    return NextResponse.json({ ok: false }, { status: 401 })
  }
  try {
    const p = getPrisma()
    if (!p) return NextResponse.json({ ok: true, pool: 'memory' })
    await p.$queryRaw`SELECT 1`
    return NextResponse.json({ ok: true, ts: Date.now() })
  } catch (e) {
    return NextResponse.json({ ok: false, error: 'db-unavailable' }, { status: 503 })
  }
}