import GoogleProvider from 'next-auth/providers/google'
import CredentialsProvider from 'next-auth/providers/credentials'
import { randomBytes, scryptSync, timingSafeEqual } from 'crypto'
import { validateEmailForAuth } from '@/lib/emailCheck'
import { getAuthSecret } from '@/lib/auth-secret'
import { verifyOtpToken } from '@/lib/otpToken'

// Two-step sign-in gate. Only returns true when the caller presents a valid
// short-lived token minted by POST /api/auth/verify-otp for this exact email —
// a password alone is not sufficient.
async function requireOtpStep(email, token) {
  if (!email) return false
  const res = verifyOtpToken(token, email)
  return res.ok
}

function hashPassword(password) {
  const salt = randomBytes(16).toString('hex')
  const derived = scryptSync(password, salt, 64).toString('hex')
  return `${salt}:${derived}`
}

function verifyPassword(password, stored) {
  if (!stored || !stored.includes(':')) return false
  const [salt, key] = stored.split(':')
  const derived = scryptSync(password, salt, 64).toString('hex')
  const a = Buffer.from(derived, 'hex')
  const b = Buffer.from(key, 'hex')
  return a.length === b.length && timingSafeEqual(a, b)
}

// In-memory demo registry mirroring prisma/seed.js so the demo app works
// out of the box with zero database setup.
const demoUsers = [
  { email: 'sunita.verma@welfare.gov.in', name: 'Sunita Verma', image: 'https://i.pravatar.cc/150?u=sunita.verma@welfare.gov.in', isAadhaarVerified: true, aadhaarLastFour: '4821' },
  { email: 'aarav.nair@welfare.gov.in', name: 'Aarav Nair', image: 'https://i.pravatar.cc/150?u=aarav.nair@welfare.gov.in', isAadhaarVerified: true, aadhaarLastFour: '9034' },
  { email: 'meena.devi@welfare.gov.in', name: 'Meena Devi', image: 'https://i.pravatar.cc/150?u=meena.devi@welfare.gov.in', isAadhaarVerified: false, aadhaarLastFour: null },
  { email: 'rajesh.kumar@welfare.gov.in', name: 'Rajesh Kumar', image: 'https://i.pravatar.cc/150?u=rajesh.kumar@welfare.gov.in', isAadhaarVerified: true, aadhaarLastFour: '1122' },
]

export const googleEnabled = Boolean(
  process.env.GOOGLE_CLIENT_ID &&
  process.env.GOOGLE_CLIENT_SECRET &&
  process.env.GOOGLE_CLIENT_ID !== 'replace-me.apps.googleusercontent.com'
)

// Secret is resolved from the environment; production fails closed when the
// env var is missing (see lib/auth-secret.js).
const JWT_SECRET = getAuthSecret()

export const authOptions = {
  secret: JWT_SECRET,
  providers: [
    ...(googleEnabled
      ? [GoogleProvider({
          clientId: process.env.GOOGLE_CLIENT_ID,
          clientSecret: process.env.GOOGLE_CLIENT_SECRET,
        })]
      : []),
    CredentialsProvider({
      id: 'email',
      name: 'Email',
      credentials: {
        email: { label: 'Email', type: 'email', placeholder: 'citizen@example.com' },
        name: { label: 'Name', type: 'text', placeholder: 'Sunita Verma' },
        password: { label: 'Password', type: 'password', placeholder: '••••••••' },
        otpToken: { label: '2FA Token', type: 'hidden' },
        image: { label: 'Image URL', type: 'text', placeholder: 'https://i.pravatar.cc/150?u=1' },
      },
      async authorize(credentials) {
        const demo = process.env.DEMO_MODE === 'true'
        let email = String(credentials?.email || '').trim().toLowerCase()
        const password = String(credentials.password || '')
        // In demo mode, fall back to a default demo account when none supplied.
        if (!email && demo) email = 'demo@sabkaadhikar.com'
        // The single shared demo account is provisioned by /api/demo/account.
        // It is the only address allowed to skip the password step, and it
        // still has to present a valid OTP token, so this is not a general
        // password bypass.
        const isDemoAccount = email === 'demo@sabkaadhikar.com'
        // Two-step sign-in: the caller must first complete the OTP step and pass
        // the short-lived signed token back here. Without it we refuse, so a
        // password alone is never enough to sign in. Applies in demo mode too
        // so the live site is equally protected (demo OTPs are surfaced to the
        // client so the flow remains testable without a mail provider).
        if (!(await requireOtpStep(email, credentials.otpToken))) return null
        if (!email) return null
        // Real mode requires a password; demo mode does not.
        if (!demo && !password && !isDemoAccount) return null
        // Reject fake/invalid emails before anything else. Demo mode is lenient
        // so the built-in demo accounts keep working out of the box.
        if (!demo && !isDemoAccount) {
          const check = await validateEmailForAuth(email)
          if (!check.ok) throw new Error(check.reason || 'Please use a valid email address.')
        }
        const known = demoUsers.find((u) => u.email === email)
        const baseUser = {
          email,
          name: (credentials.name || known?.name || 'Demo Citizen').trim() || 'Demo Citizen',
          image: credentials.image || known?.image || `https://i.pravatar.cc/150?u=${email}`,
          isAadhaarVerified: known?.isAadhaarVerified ?? isDemoAccount,
          aadhaarLastFour: known?.aadhaarLastFour ?? null,
        }
        try {
          const { getPrisma } = await import('@/lib/prisma')
          const { ensureDb } = await import('@/lib/dbBootstrap')
          const p = getPrisma()
          if (p) {
            await ensureDb(p)
            const existing = await p.user.findUnique({ where: { email } })
            if (existing) {
              if (existing.banned) return null
              // In real mode, verify the password - an account must always have
              // a stored hash. (An account created during demo mode has none; in
              // production it cannot be used without a password.) Demo mode and
              // the provisioned demo account skip the password check.
              if (!demo && !isDemoAccount) {
                if (!existing.passwordHash || !verifyPassword(password, existing.passwordHash)) {
                  return null
                }
              }
              return { id: existing.id, ...baseUser, isAadhaarVerified: existing.isAadhaarVerified, aadhaarLastFour: existing.aadhaarLastFour }
            }
            const created = await p.user.create({
              data: {
                email,
                name: baseUser.name,
                image: baseUser.image,
                isAadhaarVerified: baseUser.isAadhaarVerified,
                aadhaarLastFour: baseUser.aadhaarLastFour,
                // Demo mode stores no password; real mode hashes it.
                passwordHash: demo || isDemoAccount ? null : hashPassword(password),
              },
            })
            return { id: created.id, ...baseUser }
          }
        } catch { }
        return { id: known ? known.email : 'mock-user-' + email, ...baseUser }
      },
    }),
  ],
  pages: { signIn: '/login' },
  session: { strategy: 'jwt' },
  callbacks: {
    async session({ session, token }) {
      if (session.user && token) {
        session.user.id = token.sub
        session.user.isAadhaarVerified = token.isAadhaarVerified ?? false
        session.user.aadhaarLastFour = token.aadhaarLastFour ?? null
      }
      return session
    },
    async jwt({ token, user, trigger, session }) {
      if (user) {
        token.isAadhaarVerified = user.isAadhaarVerified ?? false
        token.aadhaarLastFour = user.aadhaarLastFour ?? null
      }
      if (trigger === 'update') {
        // Never trust a client-supplied isAadhaarVerified flag. The client
        // session.update() payload can be freely forged, so on any update we
        // re-read the citizen's real verification state from the database —
        // the JWT only ever reflects what the server confirmed.
        let dbVerified = null
        let dbLastFour = null
        try {
          const { getPrisma } = await import('@/lib/prisma')
          const p = getPrisma()
          if (p && token.sub) {
            const row = await p.user.findUnique({ where: { id: token.sub } })
            if (row) {
              dbVerified = row.isAadhaarVerified ?? false
              dbLastFour = row.aadhaarLastFour ?? null
            }
          }
        } catch { }
        if (dbVerified !== null) {
          token.isAadhaarVerified = dbVerified
          token.aadhaarLastFour = dbLastFour
        }
        // When the DB is unavailable (demo/no DATABASE_URL) the flag is left at
        // its current value rather than trusting the client payload.
      }
      return token
    },
  },
}