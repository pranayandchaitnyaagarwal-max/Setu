import { NextResponse } from 'next/server'
import { enforceRateLimit } from '@/lib/rateLimit'
import { moderateAsync } from '@/lib/moderate'
import { isAdminKey } from '@/lib/adminAccess'

export const dynamic = 'force-dynamic'

export async function POST(req) {
  const limited = enforceRateLimit(req, { key: 'feedback-post', limit: 15, windowMs: 60_000 })
  if (limited) return limited

  let body = {}
  try { body = await req.json() } catch { }

  const name = String(body.name || '').trim().slice(0, 80)
  const email = String(body.email || '').trim().slice(0, 160)
  const category = String(body.category || '').trim().slice(0, 60)
  const ratingNum = Number(body.rating)
  const rating = Number.isInteger(ratingNum) && ratingNum >= 1 && ratingNum <= 5 ? ratingNum : null
  const message = String(body.message || '').trim().slice(0, 5000)

  if (!name || !message) {
    return NextResponse.json({ error: 'Name and feedback are required.' }, { status: 400 })
  }
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: 'That email address does not look valid.' }, { status: 400 })
  }

  const mx = await moderateAsync(name + ' ' + message)
  if (!mx.ok) {
    return NextResponse.json({ error: 'Your feedback could not be sent. Please keep it respectful.' }, { status: 400 })
  }

  try {
    const { getPrisma } = await import('@/lib/prisma')
    const { ensureDb } = await import('@/lib/dbBootstrap')
    const p = getPrisma()
    if (p) {
      await ensureDb(p)
      await p.feedback.create({ data: { name, email: email || null, category: category || null, rating, message } })
    }
  } catch { }

  return NextResponse.json({ success: true })
}

export async function GET(req) {
  if (!isAdminKey(req.headers.get('x-admin-key'))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  try {
    const { getPrisma } = await import('@/lib/prisma')
    const { ensureDb } = await import('@/lib/dbBootstrap')
    const p = getPrisma()
    if (p) {
      await ensureDb(p)
      const rows = await p.feedback.findMany({ orderBy: { createdAt: 'desc' }, take: 200 })
      return NextResponse.json({ feedback: rows.map((r) => ({ id: r.id, name: r.name, email: r.email, category: r.category, rating: r.rating, message: r.message, date: r.createdAt.toISOString().slice(0, 10) })) })
    }
  } catch { }
  return NextResponse.json({ feedback: [] })
}