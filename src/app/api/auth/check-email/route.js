import { NextResponse } from 'next/server'
import { validateEmailForAuth } from '@/lib/emailCheck'

export const dynamic = 'force-dynamic'

export async function POST(req) {
  let body = {}
  try { body = await req.json() } catch {}
  const email = String(body.email || '').trim()
  const result = await validateEmailForAuth(email)
  return NextResponse.json({
    valid: result.ok,
    isGov: result.isGov || false,
    domain: result.domain || '',
    reason: result.reason || '',
  })
}

export async function GET() {
  return NextResponse.json({ ok: true, message: 'POST with { email } to validate.' })
}