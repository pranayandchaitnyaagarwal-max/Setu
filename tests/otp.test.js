import { createHmac } from 'crypto'
import { describe, it, expect } from 'vitest'
import { createOtp, verifyOtp, OTP_MAX_ATTEMPTS } from '@/lib/otpStore'
import { mintOtpToken, verifyOtpToken } from '@/lib/otpToken'
import { getAuthSecret } from '@/lib/auth-secret'

// otpStore uses the login-otp memory fallback when DATABASE_URL is absent
// (vitest runs without one), so these test the real logic with no DB.

describe('createOtp / verifyOtp', () => {
  it('creates a 6-digit code and verifies it', async () => {
    const created = await createOtp('a@b.com')
    expect(created.ok).toBe(true)
    expect(String(created.code)).toMatch(/^\d{6}$/)
    expect(created.expiresInMinutes).toBe(10)

    const good = await verifyOtp('a@b.com', created.code)
    expect(good).toEqual({ ok: true })
  })

  it('rejects wrong codes and tracks attempts', async () => {
    const created = await createOtp('wrong@b.com')
    for (let i = 1; i <= OTP_MAX_ATTEMPTS; i++) {
      const r = await verifyOtp('wrong@b.com', '000000')
      expect(r.ok).toBe(false)
      expect(r.reason).toBe('wrong')
      expect(r.attemptsLeft).toBe(OTP_MAX_ATTEMPTS - i)
    }
    // The 6th attempt (after consuming all 5) hits the limit.
    const blocked = await verifyOtp('wrong@b.com', '000000')
    expect(blocked.reason).toBe('maxAttempts')
  })

  it('rejects malformed codes', async () => {
    const r = await verifyOtp('x@b.com', '12')
    expect(r.reason).toBe('invalid')
  })
})

describe('mintOtpToken / verifyOtpToken', () => {
  it('round-trips a valid token, rejecting forged/tampered ones', () => {
    const tok = mintOtpToken('rajesh@welfare.gov.in')
    const v = verifyOtpToken(tok, 'rajesh@welfare.gov.in')
    expect(v.ok).toBe(true)
    expect(v.email).toBe('rajesh@welfare.gov.in')

    // Tamper with the signature -> invalid.
    const forged = tok.slice(0, -4) + 'beef'
    expect(verifyOtpToken(forged, 'rajesh@welfare.gov.in').reason).toBe('invalid')

    // Wrong expected email -> mismatch.
    expect(verifyOtpToken(tok, 'other@example.com').reason).toBe('mismatch')

    // Missing / malformed.
    expect(verifyOtpToken('', 'a@b.com').reason).toBe('missing')
    expect(verifyOtpToken('x|y|2fa|z', 'a@b.com').reason).toBe('malformed')
  })

  it('rejects expired tokens by time', () => {
    const parts = mintOtpToken('t@b.com').split('|')
    const payload = `${parts[0]}|1|2fa` // exp = 1ms after epoch
    const sig = createHmac('sha256', getAuthSecret()).update(payload).digest('hex')
    const expired = `${payload}|${sig}`
    expect(verifyOtpToken(expired, 't@b.com').reason).toBe('expired')
  })
})