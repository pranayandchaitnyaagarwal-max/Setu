import { NextResponse } from 'next/server'
import { isAdminKey } from '@/lib/adminAccess'
import { enforceRateLimit } from '@/lib/rateLimit'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'
export const preferredRegion = ['bom1', 'sin1', 'iad1']

// Permanently ban a Peer Connect user by their chat display name (e.g.
// "aadyaz"). Resolves every identity currently using that name, then flips
// their account into a permanent ban so the community write path rejects them
// everywhere:
//   - User.banned = true            (checked by isUserBanned on every post)
//   - ChatBan reason = "permanently banned (3 strikes)", bannedUntil = null
// Only the site admin (x-admin-key) may call this.
export async function POST(req) {
  const limited = enforceRateLimit(req, { key: 'community-ban', limit: 20, windowMs: 60_000 })
  if (limited) return limited

  if (!isAdminKey(req.headers.get('x-admin-key'))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  let body = {}
  try { body = await req.json() } catch { }
  const name = String(body.name || '').trim().slice(0, 80)
  if (!name) {
    return NextResponse.json({ error: 'A chat display name to ban is required.' }, { status: 400 })
  }

  const { getPrisma } = await import('@/lib/prisma')
  const { ensureDb } = await import('@/lib/dbBootstrap')
  const p = getPrisma()
  if (!p) {
    return NextResponse.json({ error: 'Database unavailable.' }, { status: 503 })
  }
  await ensureDb(p)

  const PERMANENT = 'permanently banned (3 strikes)'

  // Every identity currently using this display name — chats names are stored
  // server-side, but a user can also appear in presence / old messages without
  // a ChatName row, so resolve from all three (case-insensitive).
  const ids = new Set()
  const raw = { chatNames: 0, presence: 0, messages: 0 }
  try {
    const chatNames = await p.chatName.findMany({ where: { name: { equals: name, mode: 'insensitive' } }, select: { userId: true } })
    raw.chatNames = chatNames.length
    chatNames.forEach((r) => r.userId && ids.add(r.userId))
  } catch { }

  try {
    const presence = await p.presence.findMany({ where: { name: { equals: name, mode: 'insensitive' } }, select: { userId: true } })
    raw.presence = presence.length
    presence.forEach((r) => r.userId && ids.add(r.userId))
  } catch { }

  try {
    const messages = await p.communityMessage.findMany({
      where: { name: { equals: name, mode: 'insensitive' } },
      select: { userId: true },
      orderBy: { createdAt: 'desc' },
      take: 200,
    })
    raw.messages = messages.length
    messages.forEach((r) => r.userId && ids.add(r.userId))
  } catch { }

  const banned = []
  for (const uid of ids) {
    try {
      const user = await p.user.findUnique({ where: { id: uid } }).catch(() => null)
      if (user) {
        await p.user.update({ where: { id: uid }, data: { banned: true, strikeCount: Math.max(user.strikeCount || 0, 3) } })
      }
    } catch { }
    try {
      const existing = await p.chatBan.findUnique({ where: { userId: uid } }).catch(() => null)
      await p.chatBan.upsert({
        where: { userId: uid },
        update: {
          offenseCount: Math.max(existing?.offenseCount || 0, 3),
          bannedUntil: null,
          reason: PERMANENT,
          updatedAt: new Date(),
        },
        create: { userId: uid, offenseCount: 3, bannedUntil: null, reason: PERMANENT },
      })
      banned.push(uid)
    } catch { }
  }

  // If the name has no stable id anywhere (legacy rows), ban the raw name key —
  // the community write path keys bans on `userId || name`, so this still
  // blocks any future anonymous/legacy posts under that display name.
  let bannedByName = false
  if (!ids.size) {
    try {
      const existing = await p.chatBan.findUnique({ where: { userId: name } }).catch(() => null)
      await p.chatBan.upsert({
        where: { userId: name },
        update: {
          offenseCount: Math.max(existing?.offenseCount || 0, 3),
          bannedUntil: null,
          reason: PERMANENT,
          updatedAt: new Date(),
        },
        create: { userId: name, offenseCount: 3, bannedUntil: null, reason: PERMANENT },
      })
      bannedByName = true
    } catch { }
  }

  return NextResponse.json({ ok: true, name, bannedIds: banned, bannedByName, matched: raw })
}