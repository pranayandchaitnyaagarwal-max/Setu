// Step 2 of two-step sign-in: verify the OTP and mint a short-lived signed
// proof token that the Credentials authorize() stage will require.
import { NextResponse } from 'next/server'
import { validateEmailForAuth } from '@/lib/emailCheck'
import { verifyOtp } from '@/lib/otpStore'
import { mintOtpToken } from '@/lib/otpToken'
import { enforceRateLimit } from '@/lib/rateLimit'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function POST(req) {
  const limited = enforceRateLimit(req, { key: 'verify-otp', limit: 15, windowMs: 60_000 })
  if (limited) return limited
  const { email, otp } = await req.json().catch(() => ({}))
  const clean = String(email || '').trim().toLowerCase()
  if (!validateEmailForAuth(clean)) {
    return NextResponse.json({ error: 'Enter a valid email address.' }, { status: 400 })
  }
  if (!/^\d{6}$/.test(String(otp || '').trim())) {
    return NextResponse.json({ error: 'Enter the 6-digit code.' }, { status: 400 })
  }

  const result = await verifyOtp(clean, String(otp).trim())
  if (!result.ok) {
    const reasonText = {
      nopending: 'No code was requested for this email.',
      expired: 'This code has expired. Request a new one and try again.',
      maxAttempts: 'Too many incorrect attempts. Request a new code.',
      wrong: `Incorrect code.${result.attemptsLeft ? ` ${result.attemptsLeft} attempt(s) left.` : ''}`,
    }[result.reason] || 'Verification failed.'
    return NextResponse.json({ error: reasonText }, { status: 400 })
  }

  const token = mintOtpToken(clean)
  return NextResponse.json({ ok: true, token, expiresInSeconds: 3 * 60 })
}