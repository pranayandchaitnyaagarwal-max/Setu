// Strikes & permanent ban system.
//
// Users who attempt to upload a malicious attachment receive a strike. Three
// strikes = permanent ban. Banned users cannot sign in (checked in authorize)
// and cannot post to communities (checked on the write path).
import { getPrisma } from './prisma'
import { ensureDb } from './dbBootstrap'

const MAX_STRIKES = 3

// Adds a strike for a user id (or falls back to a name-keyed record for
// anonymous/demo posters). Returns { strikeCount, banned }.
export async function addStrike(userId, reason, displayName) {
  const p = getPrisma()
  if (!p) return { strikeCount: 1, banned: false } // no db → innocuous
  try {
    await ensureDb(p)
    await p.$executeRawUnsafe(
      `CREATE TABLE IF NOT EXISTS "UserStrike" (` +
        `"id" TEXT NOT NULL, "userId" TEXT NOT NULL, "reason" TEXT NOT NULL, ` +
        `"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, ` +
        `CONSTRAINT "UserStrike_pkey" PRIMARY KEY ("id"));`
    )
    await p.$executeRawUnsafe(
      `ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "strikeCount" INTEGER NOT NULL DEFAULT 0;`
    )
    await p.$executeRawUnsafe(
      `ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "banned" BOOLEAN NOT NULL DEFAULT false;`
    )
    const key = userId || displayName || 'unknown'
    // Prefer the real User row when we have an id.
    if (userId) {
      const user = await p.user.findUnique({ where: { id: userId } })
      const strikeCount = (user?.strikeCount || 0) + 1
      const banned = strikeCount >= MAX_STRIKES
      await p.user.update({
        where: { id: userId },
        data: { strikeCount, banned },
      })
      await p.$executeRawUnsafe(
        `INSERT INTO "UserStrike" ("id", "userId", "reason") VALUES ($1, $2, $3)`,
        `s_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        userId,
        String(reason || 'malicious upload')
      )
      return { strikeCount, banned }
    }
    // Fallback: strike against the usual (name-keyed) `ChatBan` record so
    // anonymous/demo posters still accumulate strikes.
    const existing = await p.chatBan.findUnique({ where: { userId: key } }).catch(() => null)
    const strikeCount = (existing?.offenseCount || 0) + 1
    const banned = strikeCount >= MAX_STRIKES
    await p.chatBan.upsert({
      where: { userId: key },
      update: {
        offenseCount: strikeCount,
        reason: banned ? 'permanently banned (3 strikes)' : String(reason || 'malicious upload'),
        bannedUntil: banned ? null : existing?.bannedUntil || null,
        updatedAt: new Date(),
      },
      create: {
        userId: key,
        offenseCount: strikeCount,
        reason: String(reason || 'malicious upload'),
      },
    })
    return { strikeCount, banned }
  } catch {
    return { strikeCount: 1, banned: false }
  }
}

// Checks whether a user id is permanently banned.
export async function isUserBanned(userId) {
  const p = getPrisma()
  if (!p || !userId) return false
  try {
    await ensureDb(p)
    await p.$executeRawUnsafe(
      `ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "banned" BOOLEAN NOT NULL DEFAULT false;`
    )
    const user = await p.user.findUnique({ where: { id: userId } })
    return Boolean(user?.banned)
  } catch {
    return false
  }
}

export { MAX_STRIKES }