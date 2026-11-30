// Two-step (2FA) sign-in OTP store.
//
// OTPs are stored hashed (never plaintext), expire after 10 minutes, allow a
// limited number of attempts, and are rate-limited per address. When a database
// is available the challenge is persisted there (works across serverless
// instances); otherwise an in-memory fallback is used so local demo mode still
// works.
import { createHash, randomInt, randomBytes, timingSafeEqual } from 'crypto'
import { getPrisma } from './prisma'
import { ensureDb } from './dbBootstrap'

const OTP_TTL_MS = 10 * 60 * 1000
export const OTP_MAX_ATTEMPTS = 5
export const OTP_RESEND_INTERVAL_MS = 30 * 1000

const memory = new Map() // email -> { codeHash, expiresAt, attempts, lastSentAt }

function codeHash(code) {
  return createHash('sha256').update(`${code}:${process.env.NEXTAUTH_SECRET || 'setu-otp'}`).digest('hex')
}

function genCode() {
  return String(randomInt(100000, 999999))
}

async function getDb() {
  const p = getPrisma()
  if (!p) return null
  try {
    await ensureDb(p)
    return p
  } catch {
    return null
  }
}

// Returns the expiry so the route can tell the client "valid for X minutes".
export async function createOtp(email) {
  const code = genCode()
  const expiresAt = new Date(Date.now() + OTP_TTL_MS)
  const p = await getDb()
  if (p) {
    const existing = await p.$queryRaw`SELECT "lastSentAt" FROM "LoginOtp" WHERE "email" = ${email}`.catch(() => [])
    if (existing?.[0]?.lastSentAt) {
      const wait = OTP_RESEND_INTERVAL_MS - (Date.now() - new Date(existing[0].lastSentAt).getTime())
      if (wait > 0) return { ok: false, retryAfterMs: wait }
    }
    await p.$executeRawUnsafe(
      `INSERT INTO "LoginOtp" ("email","codeHash","expiresAt","attempts","lastSentAt") VALUES ($1,$2,$3,0,$4)
       ON CONFLICT ("email") DO UPDATE SET "codeHash"=$2,"expiresAt"=$3,"attempts"=0,"lastSentAt"=$4`,
      email.toLowerCase(),
      codeHash(code),
      expiresAt,
      new Date()
    ).catch(() => null)
  } else {
    const prev = memory.get(email)
    if (prev?.lastSentAt) {
      const wait = OTP_RESEND_INTERVAL_MS - (Date.now() - prev.lastSentAt)
      if (wait > 0) return { ok: false, retryAfterMs: wait }
    }
    memory.set(email, { codeHash: codeHash(code), expiresAt: expiresAt.getTime(), attempts: 0, lastSentAt: Date.now() })
  }
  return { ok: true, code, expiresInMinutes: OTP_TTL_MS / 60000 }
}

export async function verifyOtp(email, code) {
  const cleanCode = String(code || '').trim()
  if (!/^\d{6}$/.test(cleanCode)) return { ok: false, reason: 'invalid' }
  const key = email.toLowerCase()
  const p = await getDb()
  if (p) {
    const rows = await p.$queryRaw`SELECT "codeHash","expiresAt","attempts" FROM "LoginOtp" WHERE "email" = ${key}`.catch(() => [])
    const row = rows?.[0]
    if (!row) return { ok: false, reason: 'nopending' }
    const att = Number(row.attempts) || 0
    if (att >= OTP_MAX_ATTEMPTS) {
      await p.$executeRawUnsafe(`DELETE FROM "LoginOtp" WHERE "email" = $1`, key).catch(() => {})
      return { ok: false, reason: 'maxAttempts' }
    }
    if (new Date(row.expiresAt).getTime() < Date.now()) {
      await p.$executeRawUnsafe(`DELETE FROM "LoginOtp" WHERE "email" = $1`, key).catch(() => {})
      return { ok: false, reason: 'expired' }
    }
    const good = safeEqual(row.codeHash, codeHash(cleanCode))
    const newAtt = att + 1
    await p.$executeRawUnsafe(`UPDATE "LoginOtp" SET "attempts" = $1 WHERE "email" = $2`, newAtt, key).catch(() => {})
    if (good) await p.$executeRawUnsafe(`DELETE FROM "LoginOtp" WHERE "email" = $1`, key).catch(() => {})
    return good ? { ok: true } : { ok: false, reason: 'wrong', attemptsLeft: OTP_MAX_ATTEMPTS - newAtt }
  }
  const rec = memory.get(key)
  if (!rec) return { ok: false, reason: 'nopending' }
  if (rec.attempts >= OTP_MAX_ATTEMPTS) {
    memory.delete(key)
    return { ok: false, reason: 'maxAttempts' }
  }
  if (rec.expiresAt < Date.now()) {
    memory.delete(key)
    return { ok: false, reason: 'expired' }
  }
  rec.attempts += 1
  if (safeEqual(rec.codeHash, codeHash(cleanCode))) {
    memory.delete(key)
    return { ok: true }
  }
  return { ok: false, reason: 'wrong', attemptsLeft: OTP_MAX_ATTEMPTS - rec.attempts }
}

function safeEqual(a, b) {
  const ba = Buffer.from(String(a || ''), 'hex')
  const bb = Buffer.from(String(b || ''), 'hex')
  return ba.length === bb.length && ba.length > 0 && timingSafeEqual(ba, bb)
}

export { genCode, randomBytes }