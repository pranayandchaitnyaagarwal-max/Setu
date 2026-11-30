// Short-lived signed tokens proving the user completed the OTP step of
// two-step (2FA) sign-in. HMAC-signed with the shared auth secret, so only the
// server can mint or validate them. Valid for 3 minutes to bound replay.
import { createHmac, timingSafeEqual } from 'crypto'
import { getAuthSecret } from './auth-secret'

export const OTP_TOKEN_TTL_MS = 3 * 60 * 1000

export function mintOtpToken(email) {
  const exp = Date.now() + OTP_TOKEN_TTL_MS
  const payload = `${email.toLowerCase()}|${exp}|2fa`
  const sig = createHmac('sha256', getAuthSecret()).update(payload).digest('hex')
  return `${payload}|${sig}`
}

// Returns { ok, email } or { ok: false, reason }.
export function verifyOtpToken(token, expectedEmail) {
  if (!token || typeof token !== 'string') return { ok: false, reason: 'missing' }
  const parts = token.split('|')
  if (parts.length !== 4) return { ok: false, reason: 'malformed' }
  const [email, expStr, kind, sig] = parts
  if (kind !== '2fa') return { ok: false, reason: 'malformed' }
  const exp = Number(expStr)
  if (!exp || Number.isNaN(exp)) return { ok: false, reason: 'malformed' }
  const payload = `${email}|${expStr}|2fa`
  const want = createHmac('sha256', getAuthSecret()).update(payload).digest('hex')
  const a = Buffer.from(sig, 'hex')
  const b = Buffer.from(want, 'hex')
  if (a.length !== b.length || !timingSafeEqual(a, b)) return { ok: false, reason: 'invalid' }
  if (Date.now() > exp) return { ok: false, reason: 'expired' }
  if (expectedEmail && email.toLowerCase() !== expectedEmail.toLowerCase()) {
    return { ok: false, reason: 'mismatch' }
  }
  return { ok: true, email }
}