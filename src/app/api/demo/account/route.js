// One-click demo account.
//
// Provisions a single, fixed demo citizen (never an arbitrary address) and
// returns a short-lived OTP proof so the client can complete the normal
// NextAuth sign-in without a mailbox. The demo citizen is Aadhaar-verified and
// carries a pre-confirmed official posting so every part of the product -
// dashboard, admin oversight, schemes, communities - is reachable.
import { NextResponse } from 'next/server'
import { mintOtpToken } from '@/lib/otpToken'
import { adminPassword } from '@/lib/adminAccess'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const DEMO_EMAIL = 'demo@sabkaadhikar.com'
const DEMO_NAME = 'Demo Citizen'

export async function POST() {
  if (process.env.DEMO_ACCOUNT_DISABLED === 'true') {
    return NextResponse.json({ error: 'The demo account is disabled.' }, { status: 403 })
  }

  try {
    const { getPrisma } = await import('@/lib/prisma')
    const { ensureDb } = await import('@/lib/dbBootstrap')
    const p = getPrisma()
    if (p) {
      await ensureDb(p)
      await p.user.upsert({
        where: { email: DEMO_EMAIL },
        create: {
          email: DEMO_EMAIL,
          name: DEMO_NAME,
          image: 'https://i.pravatar.cc/150?u=demo@sabkaadhikar.com',
          isAadhaarVerified: true,
          aadhaarLastFour: '0000',
        },
        update: {
          name: DEMO_NAME,
          isAadhaarVerified: true,
          aadhaarLastFour: '0000',
          banned: false,
        },
      })
    }
  } catch {
    // No database configured: the demo still signs in against the in-memory
    // demo registry, so the account works end to end.
  }

  const reverifyAt = new Date()
  reverifyAt.setMonth(reverifyAt.getMonth() + 6)

  return NextResponse.json({
    ok: true,
    email: DEMO_EMAIL,
    name: DEMO_NAME,
    otpToken: mintOtpToken(DEMO_EMAIL),
    // Only handed out while the admin password is still the documented demo
    // default. Once ADMIN_PASSWORD is set, the demo cannot escalate itself.
    adminKey: process.env.ADMIN_PASSWORD ? null : adminPassword(),
    official: {
      id: 'demo-official',
      name: DEMO_NAME,
      email: DEMO_EMAIL,
      phone: '9000000000',
      position: 'State Nodal Officer',
      department: 'Revenue / District Administration',
      district: 'Pune',
      state: 'Maharashtra',
      status: 'verified',
      confidence: 'high',
      rolePattern: 'Nodal officer',
      otpVerified: true,
      verifiedAt: new Date().toISOString(),
      reverifyAt: reverifyAt.toISOString(),
    },
  })
}
