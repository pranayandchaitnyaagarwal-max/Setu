import { NextResponse } from 'next/server'
import { enforceRateLimit } from '@/lib/rateLimit'

export const dynamic = 'force-dynamic'

// Privacy-first analytics endpoint. It records nothing that can identify a
// visitor — only a page path and the UTC date. No IP, no cookies, no user id,
// no user-agent is stored. Aggregate counts are exposed publicly.

export async function POST(req) {
  const limited = enforceRateLimit(req, { key: 'analytics', limit: 60, windowMs: 60_000 })
  if (limited) return limited

  let path = ''
  try {
    const body = await req.json().catch(() => ({}))
    path = String(body.path || '').slice(0, 200)
  } catch { }
  // Only accept plain-looking internal paths so the table can't be flooded
  // with junk/URLs from the outside.
  if (!/^\/[a-zA-Z0-9/._-]*$/.test(path)) return NextResponse.json({ ok: false }, { status: 400 })

  const day = new Date().toISOString().slice(0, 10)

  const { getPrisma } = await import('@/lib/prisma')
  const { ensureDb } = await import('@/lib/dbBootstrap')
  const p = getPrisma()
  if (p) {
    try {
      await ensureDb(p)
      await p.$executeRawUnsafe(
        `INSERT INTO "PageView" ("id", "path", "day", "count") VALUES ($1, $2, $3, 1)
         ON CONFLICT ("id") DO UPDATE SET "count" = "PageView"."count" + 1`,
        `${path}|${day}`,
        path,
        day
      )
      return NextResponse.json({ ok: true })
    } catch { }
  }
  return NextResponse.json({ ok: true })
}

export async function GET(req) {
  const path = req.nextUrl.searchParams.get('path') || ''
  const { getPrisma } = await import('@/lib/prisma')
  const p = getPrisma()
  if (!p) return NextResponse.json({ views: [], total: 0 })
  try {
    const { ensureDb } = await import('@/lib/dbBootstrap')
    await ensureDb(p)
    if (path) {
      const rows = await p.$queryRawUnsafe(
        `SELECT "day", "count" FROM "PageView" WHERE "path" = $1 ORDER BY "day" DESC LIMIT 60`,
        path
      )
      return NextResponse.json({ views: rows })
    }
    const rows = await p.$queryRawUnsafe(
      `SELECT "path", SUM("count") as total FROM "PageView" GROUP BY "path" ORDER BY total DESC LIMIT 100`
    )
    const grand = await p.$queryRawUnsafe(`SELECT COALESCE(SUM("count"),0) as total FROM "PageView"`)
    return NextResponse.json({ views: rows, total: Number(grand[0]?.total || 0) })
  } catch {
    return NextResponse.json({ views: [], total: 0 })
  }
}