import { NextResponse } from 'next/server'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const maxDuration = 30

export async function POST(req) {
  let body = {}
  try { body = await req.json() } catch { }
  const issue = String(body.issue || '').trim().slice(0, 800)
  if (!issue) {
    return NextResponse.json({ error: 'Issue is required.' }, { status: 400 })
  }
  const { classify } = await import('@/lib/classify')
  const result = await classify(issue)
  return NextResponse.json(result)
}
