import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'
export const maxDuration = 60
export const preferredRegion = ['bom1', 'sin1', 'iad1']

export async function GET() {
  try {
    const { getPrisma } = await import('@/lib/prisma')
    const { ensureDb } = await import('@/lib/dbBootstrap')
    const p = getPrisma()
    if (p) {
      await ensureDb(p)
      const rows = await p.suggestion.findMany({ orderBy: { createdAt: 'desc' }, take: 200 })
      return NextResponse.json({ suggestions: rows.map((r) => ({ id: r.id, name: r.name, text: r.text, district: r.district, state: r.state, attachment: (r.attachment && r.attachment.length <= 4000000) ? r.attachment : null, date: r.createdAt.toISOString().slice(0, 10) })) })
    }
  } catch { }
  return NextResponse.json({ suggestions: [] })
}

export async function POST(req) {
  let body = {}
  try { body = await req.json() } catch { }

  const name = String(body.name || '').trim()
  const text = String(body.text || '').trim()
  const district = String(body.district || '').trim()
  const state = String(body.state || '').trim()
  const attachment = body.attachment ? String(body.attachment).slice(0, 1431655800) : null
  const attachmentId = String(body.attachmentId || '').trim()

  if (!name || !text) {
    return NextResponse.json({ error: 'Name and suggestion text are required.' }, { status: 400 })
  }

  let stagedAttachment = null
  if (attachmentId) {
    const { getSessionIdentity } = await import('@/lib/session')
    const { takeChatAttachment } = await import('@/lib/community')
    const reporter = await getSessionIdentity()
    if (reporter?.id) stagedAttachment = await takeChatAttachment(attachmentId, reporter.id)
  }

  // Text and image moderation are independent LLM calls — run them in parallel
  // so cold-start latency doesn't stack past the function time limit.
  const { moderateAsync } = await import('@/lib/moderate')
  const visPayload = stagedAttachment?.data || attachment
  const modP = Promise.all([moderateAsync(name), moderateAsync(text)])
  const visP = visPayload
    ? import('@/lib/scan').then(async ({ moderateImage }) =>
        moderateImage(visPayload, 'civic issues such as cleanliness, roads, water, sanitation and infrastructure')
      )
    : Promise.resolve(null)
  const [[nameOk, textOk], vis] = await Promise.all([modP, visP])

  if (!nameOk.ok || !textOk.ok) {
    return NextResponse.json({ error: 'Your suggestion could not be posted. Please keep it respectful.' }, { status: 400 })
  }

  // Images attached to a suggestion must also be clean and on-topic. An
  // inappropriate photo (nudity, sexual/"romantic" imagery, profanity, hate)
  // is rejected outright. A personal or celebratory photo that just misses the
  // topic gets a softer "are you sure?" warning instead.
  if (vis && !vis.safe) {
    if (vis.reason === 'unrelated') {
      return NextResponse.json(
        { error: 'Are you sure this image is related to this civic issue? Please share a relevant photo instead.' },
        { status: 400 }
      )
    }
    return NextResponse.json({ error: 'That image contains inappropriate content and cannot be posted.' }, { status: 400 })
  }

  try {
    const { getPrisma } = await import('@/lib/prisma')
    const { ensureDb } = await import('@/lib/dbBootstrap')
    const p = getPrisma()
    if (p) {
      await ensureDb(p)
      const id = 'SGG-' + Math.random().toString(36).slice(2, 8).toUpperCase()
      await p.suggestion.create({
        data: { id, name, text, district: district || null, state: state || null, attachment: stagedAttachment || attachment },
      })
    }
  } catch { }

  const debug = new URL(req.url).searchParams.get('debug') === '1'
  const id = 'SGG-' + Math.random().toString(36).slice(2, 8).toUpperCase()
  return NextResponse.json({ success: true, id, ...(debug && vis ? { _vis: vis } : {}) })
}
