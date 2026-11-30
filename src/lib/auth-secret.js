// Single source of truth for the NextAuth JWT secret. Both the auth options
// and the middleware must use the exact same secret, otherwise sessions signed
// by one are rejected by the other.
//
// Production at runtime: requires NEXTAUTH_SECRET to be set — we fail closed
// rather than silently signing tokens with a hardcoded fallback.
// Non-production (local dev, demo): falls back to a demo secret so the app
// still runs out of the box with zero setup.
const DEMO_SECRET = 'dev-only-please-set-NEXTAUTH_SECRET-in-production'

export function getAuthSecret() {
  const env = process.env.NEXTAUTH_SECRET
  if (env && env.length >= 16) return env
  // next build also runs with NODE_ENV=production; never throw during the
  // build itself (the runtime environment has the real secret).
  if (process.env.NODE_ENV === 'production' && !process.env.NEXT_PHASE) {
    throw new Error(
      'NEXTAUTH_SECRET is not set. Set a strong secret in the production environment — refusing to start with an insecure fallback.'
    )
  }
  return DEMO_SECRET
}

export function isSecureSecret() {
  return Boolean(process.env.NEXTAUTH_SECRET && process.env.NEXTAUTH_SECRET.length >= 16)
}