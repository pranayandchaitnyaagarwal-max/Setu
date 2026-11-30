// Step 1 of two-step sign-in: generate and deliver an email OTP.
import { NextResponse } from 'next/server'
import { validateEmailForAuth } from '@/lib/emailCheck'
import { createOtp } from '@/lib/otpStore'
import { deliverOtp } from '@/lib/otpSender'
import { enforceRateLimit } from '@/lib/rateLimit'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function POST(req) {
  // Per-IP guard on top of the per-address resend limit in otpStore.
  const limited = enforceRateLimit(req, { key: 'send-otp', limit: 10, windowMs: 60_000 })
  if (limited) return limited
  const { email } = await req.json().catch(() => ({}))
  const clean = String(email || '').trim().toLowerCase()
  if (!validateEmailForAuth(clean)) {
    return NextResponse.json({ error: 'Enter a valid email address.' }, { status: 400 })
  }

  // Send the OTP. Sign-up uses the same manual (email/password) provider, so
  // the same two-step flow covers both signing in and creating an account. The
  // per-address resend rate limit (see otpStore) bounds abuse.

  const created = await createOtp(clean)
  if (!created.ok) {
    return NextResponse.json(
      { error: 'Wait a moment before requesting another code.', retryAfterMs: created.retryAfterMs },
      { status: 429 }
    )
  }

  const result = await deliverOtp({ email: clean, otp: created.code })
  // In demo mode (no SMS/email provider configured) the code is surfaced to the
  // client so the flow is fully testable — never done when real delivery works
  // OR in production (DEMO_MODE != true): there the OTP must arrive by email,
  // and leaking it back to the client would defeat the two-step gate.
  if (!result.delivered && process.env.DEMO_MODE !== 'true') {
    return NextResponse.json(
      { error: 'We could not deliver the code to your email right now. Please try again in a moment.' },
      { status: 503 }
    )
  }
  return NextResponse.json({
    ok: true,
    channel: result.channel,
    demoCode: result.delivered ? null : created.code,
    expiresInMinutes: created.expiresInMinutes,
  })
}