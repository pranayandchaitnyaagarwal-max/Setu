// Official onboarding + oversight review API.
//
// The flow is deliberately three-stage:
//   1. The applicant proves control of a government mailbox with an OTP.
//   2. The server scores the address (domain + role pattern) for confidence.
//   3. The account stays in `pending_official_verification` until a moderator
//      confirms the posting. Confirmed postings expire after six months
//      because officials transfer, and the account falls back to review.
import { NextResponse } from 'next/server'
import {
  assessOfficialEmail,
  nextReverificationDate,
  isReverificationDue,
} from '@/lib/identity'
import { verifyOtpToken } from '@/lib/otpToken'
import { isAdminKey } from '@/lib/adminAccess'
import { enforceRateLimit } from '@/lib/rateLimit'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const PENDING = 'pending_official_verification'

// Used when DATABASE_URL is not configured (pure demo). Mirrors the DB shape.
const memory = (globalThis.__setuOfficials ||= new Map())

function present(row, source) {
  const due = isReverificationDue(row.verifiedAt)
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    phone: row.phone,
    position: row.position,
    department: row.department || '',
    district: row.district,
    state: row.state,
    status: row.status === 'verified' && due ? PENDING : row.status,
    storedStatus: row.status,
    confidence: row.confidence || 'standard',
    rolePattern: row.rolePattern || null,
    otpVerified: Boolean(row.otpVerified),
    verifiedAt: row.verifiedAt ? new Date(row.verifiedAt).toISOString() : null,
    reverifyAt: row.reverifyAt ? new Date(row.reverifyAt).toISOString() : null,
    revalidationDue: due,
    source,
  }
}

async function db() {
  try {
    const { getPrisma } = await import('@/lib/prisma')
    const { ensureDb } = await import('@/lib/dbBootstrap')
    const p = getPrisma()
    if (!p) return null
    await ensureDb(p)
    return p
  } catch {
    return null
  }
}

export async function GET(req) {
  const key = req.headers.get('x-admin-key') || ''
  if (!isAdminKey(key)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  const p = await db()
  if (!p) {
    return NextResponse.json({ officials: [...memory.values()].map((r) => present(r, 'memory')) })
  }
  const rows = await p.official.findMany({ orderBy: { createdAt: 'desc' }, take: 300 })
  return NextResponse.json({ officials: rows.map((r) => present(r, 'db')) })
}

export async function POST(req) {
  const limited = enforceRateLimit(req, { key: 'officials-register', limit: 12, windowMs: 60_000 })
  if (limited) return limited

  const body = await req.json().catch(() => ({}))
  const email = String(body.email || '').trim().toLowerCase()
  const otpToken = String(body.otpToken || '')
  const verdict = assessOfficialEmail(email)

  if (!verdict.isGov) {
    return NextResponse.json({ error: verdict.message }, { status: 400 })
  }
  const otp = verifyOtpToken(otpToken, email)
  if (!otp.ok) {
    return NextResponse.json(
      { error: 'Confirm the 6-digit code sent to your official email before continuing.' },
      { status: 400 }
    )
  }

  const row = {
    id: 'off_' + Math.random().toString(36).slice(2, 12),
    name: String(body.name || '').trim().slice(0, 120),
    email,
    phone: String(body.phone || '').replace(/\D/g, '').slice(0, 10),
    position: String(body.position || '').trim().slice(0, 120),
    department: String(body.department || '').trim().slice(0, 120),
    district: String(body.district || '').trim().slice(0, 120),
    state: String(body.state || '').trim().slice(0, 120),
    status: PENDING,
    confidence: verdict.confidence,
    rolePattern: verdict.rolePattern,
    otpVerified: true,
    verifiedAt: null,
    reverifyAt: null,
    reviewedBy: null,
  }
  if (!row.name || !row.position || !row.state || !row.district || !/^\d{10}$/.test(row.phone)) {
    return NextResponse.json({ error: 'Complete every field with a valid 10-digit phone number.' }, { status: 400 })
  }

  const p = await db()
  if (!p) {
    memory.set(email, row)
    return NextResponse.json({ ok: true, official: present(row, 'memory') })
  }
  const saved = await p.official.upsert({
    where: { email },
    create: row,
    update: {
      name: row.name,
      phone: row.phone,
      position: row.position,
      department: row.department,
      district: row.district,
      state: row.state,
      status: PENDING,
      confidence: row.confidence,
      rolePattern: row.rolePattern,
      otpVerified: true,
      verifiedAt: null,
      reverifyAt: null,
    },
  })
  return NextResponse.json({ ok: true, official: present(saved, 'db') })
}

export async function PATCH(req) {
  const key = req.headers.get('x-admin-key') || ''
  if (!isAdminKey(key)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  const body = await req.json().catch(() => ({}))
  const id = String(body.id || '')
  const action = String(body.action || '')
  const reviewer = String(body.reviewedBy || 'Oversight').slice(0, 80)
  if (!id) return NextResponse.json({ error: 'Missing official id.' }, { status: 400 })

  const now = new Date()
  const patch = {
    approve: {
      status: 'verified',
      verifiedAt: now,
      reverifyAt: nextReverificationDate(now),
      reviewedBy: reviewer,
    },
    reject: { status: 'rejected', verifiedAt: null, reverifyAt: null, reviewedBy: reviewer },
    reverify: {
      status: 'verified',
      verifiedAt: now,
      reverifyAt: nextReverificationDate(now),
      reviewedBy: reviewer,
    },
    suspend: { status: PENDING, verifiedAt: null, reverifyAt: null, reviewedBy: reviewer },
  }[action]
  if (!patch) return NextResponse.json({ error: 'Unknown action.' }, { status: 400 })

  const p = await db()
  if (!p) {
    const row = [...memory.values()].find((r) => r.id === id)
    if (!row) return NextResponse.json({ error: 'Not found.' }, { status: 404 })
    Object.assign(row, patch)
    return NextResponse.json({ ok: true, official: present(row, 'memory') })
  }
  const updated = await p.official.update({ where: { id }, data: patch })
  return NextResponse.json({ ok: true, official: present(updated, 'db') })
}
