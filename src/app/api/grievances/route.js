import { NextResponse } from 'next/server'
import { enforceRateLimit } from '@/lib/rateLimit'

export const dynamic = 'force-dynamic'

function genTrackingId() {
  return `#G-${Math.floor(10000 + Math.random() * 90000)}${String.fromCharCode(65 + Math.floor(Math.random() * 26))}`
}

export async function GET() {
  try {
    const { getPrisma } = await import('@/lib/prisma')
    const { ensureDb } = await import('@/lib/dbBootstrap')
    const p = getPrisma()
    if (p) {
      await ensureDb(p)
      const rows = await p.grievance.findMany({ orderBy: { createdAt: 'desc' }, take: 200 })
      const mapped = rows.map((r) => ({
        id: r.id,
        trackingId: r.trackingId,
        name: r.name,
        welfareId: r.welfareId,
        issue: r.issue,
        district: r.district,
        state: r.state,
        lat: r.lat,
        lng: r.lng,
        category: r.category,
        status: r.status,
        resolution: r.resolution,
        date: r.createdAt.toISOString().slice(0, 10),
        createdAt: r.createdAt.toISOString(),
      }))
      return NextResponse.json({ grievances: mapped })
    }
  } catch { }
  return NextResponse.json({ grievances: [] })
}

// Admin status workflow: the oversight panel flips a grievance's status through
// these states. Requires the admin key (verified in the password gate).
const VALID_STATUSES = ['Pending', 'Under Review', 'Resolved', 'Rejected']

export async function PATCH(req) {
  const { isAdminKey } = await import('@/lib/adminAccess')
  const key = req.headers.get('x-admin-key') || ''
  if (!isAdminKey(key)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  let body = {}
  try {
    body = await req.json()
  } catch { }
  const trackingId = String(body.trackingId || '').trim()
  const status = VALID_STATUSES.includes(body.status) ? body.status : null
  if (!trackingId) return NextResponse.json({ error: 'Tracking ID is required.' }, { status: 400 })
  if (!status) return NextResponse.json({ error: 'Invalid status.' }, { status: 400 })
  const resolution = body.resolution ? String(body.resolution).trim().slice(0, 1000) : null
  try {
    const { getPrisma } = await import('@/lib/prisma')
    const { ensureDb } = await import('@/lib/dbBootstrap')
    const p = getPrisma()
    if (p) {
      await ensureDb(p)
      const updated = await p.grievance.update({
        where: { trackingId },
        data: { status, ...(resolution ? { resolution } : {}) },
      })
      return NextResponse.json({
        ok: true,
        grievance: {
          trackingId: updated.trackingId,
          status: updated.status,
          resolution: updated.resolution,
        },
      })
    }
  } catch { }
  return NextResponse.json({ error: 'Could not update the grievance.' }, { status: 500 })
}

export async function POST(req) {
  const limited = enforceRateLimit(req, { key: 'grievance-post', limit: 10, windowMs: 60_000 })
  if (limited) return limited
  let body = {}
  try {
    body = await req.json()
  } catch { }

  const name = String(body.name || '').trim()
  const welfareId = String(body.welfareId || '').trim()
  const issue = String(body.issue || '').trim()
  const district = String(body.district || '').trim()
  const state = String(body.state || '').trim()
  const lat = body.lat ?? null
  const lng = body.lng ?? null
  const attachment = body.attachment ? String(body.attachment).slice(0, 1431655800) : null
  const attachmentId = String(body.attachmentId || '').trim()
  const location = body.location ? String(body.location).trim().slice(0, 200) : null
  const category = body.category ? String(body.category).trim().slice(0, 60) : ''

  if (!name || !issue) {
    return NextResponse.json({ error: 'Please provide your name and your problem.' }, { status: 400 })
  }

  // Welfare ID is optional. If supplied it must be well-formed.
  if (welfareId && !/^WELF-\d{4}-\d{4}$/.test(welfareId)) {
    return NextResponse.json({ error: 'The Welfare ID you entered is not valid.' }, { status: 400 })
  }

  // Location, when provided, must be inside India (server-side enforcement).
  if (lat != null && lng != null) {
    const { isPointInIndia } = await import('@/lib/india')
    if (!isPointInIndia(Number(lat), Number(lng))) {
      return NextResponse.json(
        { error: 'This location is not in India. For now, Sabka Adhikar only accepts locations within India.' },
        { status: 400 }
      )
    }
  }

  const { moderateAsync } = await import('@/lib/moderate')
  if (!(await moderateAsync(name)).ok || !(await moderateAsync(issue)).ok) {
    return NextResponse.json(
      { error: 'Your submission could not be posted. Please keep it respectful.' },
      { status: 400 }
    )
  }

  // Chunked upload support: a large image arrives as a staged attachment id.
  let stagedAttachment = null
  if (attachmentId) {
    const { getSessionIdentity } = await import('@/lib/session')
    const { takeChatAttachment } = await import('@/lib/community')
    const reporter = await getSessionIdentity()
    if (reporter?.id) stagedAttachment = await takeChatAttachment(attachmentId, reporter.id)
  }

  // AI-assisted categorisation: if the client didn't already supply a category,
  // classify the typed problem into an existing category or give it a new name.
  let finalCategory = category
  let isNewCategory = false
  if (!finalCategory) {
    const { classify } = await import('@/lib/classify')
    const cls = await classify(issue)
    if (cls) {
      finalCategory = cls.category
      isNewCategory = cls.new === true
    }
  }
  if (!finalCategory) finalCategory = issue.slice(0, 60)

  // Auto-link a community for this problem group. The first reporter becomes
  // the creator/admin; anyone reporting the same problem joins that community.
  let community = null
  const { joinOrCreateGroup } = await import('@/lib/community')
  const { getSessionIdentity } = await import('@/lib/session')
  const reporter = await getSessionIdentity()
  community = await joinOrCreateGroup(finalCategory, name, reporter?.id || null)

  const trackingId = genTrackingId()

  try {
    const { getPrisma } = await import('@/lib/prisma')
    const { ensureDb } = await import('@/lib/dbBootstrap')
    const p = getPrisma()
    if (p) {
      await ensureDb(p)
      await p.grievance.create({
        data: {
          trackingId,
          name,
          welfareId,
          issue,
          category: finalCategory,
          district: district || 'Unspecified',
          state: state || 'Unspecified',
          lat: lat ? String(lat) : null,
          lng: lng ? String(lng) : null,
          attachment: stagedAttachment || attachment,
          location,
          status: 'Pending',
        },
      })
    }
  } catch {
    // DB unavailable — still return a tracking id for the demo flow.
  }

  return NextResponse.json({
    success: true,
    trackingId,
    category: finalCategory,
    isNewCategory,
    community: community ? { key: community.key, name: community.name, isNew: !!community.isNew, isAdmin: !!community.isAdmin } : null,
  })
}
