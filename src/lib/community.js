// Storage for the Peer Connect feature.
// Messages and groups are persisted in the database so the group chats are
// permanent. Tables are created on first use if they do not exist. When no
// database is configured, an in-memory store is used.
import { getPrisma } from './prisma'
import { ensureDb } from './dbBootstrap'

// In-memory fallback used only when the database is unavailable.
const memory = {}
let memCounter = 100
export let dbError = ''

// Communities suggested to citizens (a curated, AI-style set of policy areas
// people commonly need help with). Joining one creates a real community.
const SUGGESTED_COMMUNITIES = [
  'Education & Schools',
  'Health & Hospitals',
  'Employment & Wages',
  'Housing & Shelter',
  'Pension & Retirement',
  'Food Security (PDS)',
  'Women & Child Welfare',
  'Disability Support',
  'Rural Development',
  'Digital Identity (Aadhaar)',
  'Grievance Redressal',
  'Tribal Welfare',
]

let tableReady = null
function ensureTable(p) {
  if (tableReady) return tableReady
  tableReady = (async () => {
    // Fast path: when the chat tables already exist (normal case) skip the
    // ~40-statement bootstrap entirely — one cheap catalog query instead of
    // dozens of round-trips, so cold start stays fast.
    try {
      const rows = await p.$queryRaw`
        SELECT to_regclass('"CommunityMessage"') AS c,
               to_regclass('"Presence"') AS pr,
               to_regclass('"MessageReaction"') AS r,
               to_regclass('"ChatReport"') AS cr
      `
      if (rows?.[0]?.c && rows?.[0]?.pr && rows?.[0]?.r && rows?.[0]?.cr) {
        // Tables already exist (common case). Old schemas only have a plain
        // category index; ensure the composite (category, createdAt) index that
        // backs the ordered last-100 message read exists too, so the chat stays
        // fast as a category grows. Memoized, so this is one cheap idempotent
        // statement per server process, then a no-op forever.
        await p.$executeRawUnsafe(
          `CREATE INDEX IF NOT EXISTS "CommunityMessage_category_createdAt_idx" ON "CommunityMessage"("category", "createdAt");`
        ).catch(() => {})
        return true
      }
    } catch { }
    await ensureDb(p)
    await p.$executeRawUnsafe(
      `CREATE TABLE IF NOT EXISTS "CommunityMessage" (` +
        `"id" TEXT NOT NULL, "category" TEXT NOT NULL, "name" TEXT NOT NULL, ` +
        `"message" TEXT NOT NULL, "attachment" TEXT, ` +
        `"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, ` +
        `CONSTRAINT "CommunityMessage_pkey" PRIMARY KEY ("id"));`
    )
    await p.$executeRawUnsafe(
      `CREATE INDEX IF NOT EXISTS "CommunityMessage_category_idx" ON "CommunityMessage"("category");`
    )
    await p.$executeRawUnsafe(
      `ALTER TABLE "CommunityMessage" ADD COLUMN IF NOT EXISTS "attachment" TEXT;`
    )
    await p.$executeRawUnsafe(
      `ALTER TABLE "CommunityMessage" ADD COLUMN IF NOT EXISTS "userId" TEXT;`
    )
    await p.$executeRawUnsafe(
      `ALTER TABLE "CommunityMessage" ADD COLUMN IF NOT EXISTS "hiddenFor" TEXT;`
    )
    await p.$executeRawUnsafe(
      `CREATE TABLE IF NOT EXISTS "CommunityGroup" (` +
        `"id" TEXT NOT NULL, "key" TEXT NOT NULL, "name" TEXT NOT NULL, ` +
        `"createdBy" TEXT, ` +
        `"members" TEXT, ` +
        `"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, ` +
        `CONSTRAINT "CommunityGroup_pkey" PRIMARY KEY ("id"), ` +
        `CONSTRAINT "CommunityGroup_key_key" UNIQUE ("key"));`
    )
    await p.$executeRawUnsafe(
      `ALTER TABLE "CommunityGroup" ADD COLUMN IF NOT EXISTS "createdBy" TEXT;`
    )
    await p.$executeRawUnsafe(
      `ALTER TABLE "CommunityGroup" ADD COLUMN IF NOT EXISTS "members" TEXT;`
    )
    await p.$executeRawUnsafe(
      `ALTER TABLE "CommunityGroup" ADD COLUMN IF NOT EXISTS "createdById" TEXT;`
    )
    await p.$executeRawUnsafe(
      `CREATE TABLE IF NOT EXISTS "ChatName" (` +
        `"userId" TEXT NOT NULL, "name" TEXT NOT NULL, ` +
        `"updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, ` +
        `CONSTRAINT "ChatName_pkey" PRIMARY KEY ("userId"));`
    )
    await p.$executeRawUnsafe(
      `CREATE TABLE IF NOT EXISTS "UploadChunk" (` +
        `"id" TEXT NOT NULL, "uploadId" TEXT NOT NULL, "idx" INTEGER NOT NULL, ` +
        `"data" TEXT NOT NULL, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, ` +
        `CONSTRAINT "UploadChunk_pkey" PRIMARY KEY ("id"));`
    )
    await p.$executeRawUnsafe(
      `CREATE INDEX IF NOT EXISTS "UploadChunk_uploadId_idx" ON "UploadChunk" ("uploadId");`
    )
    await p.$executeRawUnsafe(
      `CREATE TABLE IF NOT EXISTS "ChatAttachment" (` +
        `"id" TEXT NOT NULL, "userId" TEXT NOT NULL, "data" TEXT NOT NULL, ` +
        `"mime" TEXT NOT NULL DEFAULT 'image/jpeg', "name" TEXT, "size" INTEGER NOT NULL, ` +
        `"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, ` +
        `CONSTRAINT "ChatAttachment_pkey" PRIMARY KEY ("id"));`
    )
    await p.$executeRawUnsafe(
      `CREATE TABLE IF NOT EXISTS "Presence" (` +
        `"id" TEXT NOT NULL, "category" TEXT NOT NULL, "userId" TEXT, "name" TEXT NOT NULL, ` +
        `"lastSeenAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, ` +
        `"typingUntil" TIMESTAMP(3), ` +
        `"updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, ` +
        `CONSTRAINT "Presence_pkey" PRIMARY KEY ("id"));`
    )
    await p.$executeRawUnsafe(
      `CREATE INDEX IF NOT EXISTS "Presence_category_idx" ON "Presence"("category");`
    )
    await p.$executeRawUnsafe(
      `CREATE TABLE IF NOT EXISTS "MessageReaction" (` +
        `"id" TEXT NOT NULL, "category" TEXT NOT NULL, "messageId" TEXT NOT NULL, ` +
        `"emoji" TEXT NOT NULL, "userId" TEXT, "name" TEXT NOT NULL, ` +
        `"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, ` +
        `CONSTRAINT "MessageReaction_pkey" PRIMARY KEY ("id"));`
    )
    await p.$executeRawUnsafe(
      `CREATE INDEX IF NOT EXISTS "MessageReaction_category_messageId_idx" ON "MessageReaction"("category", "messageId");`
    )
  })().catch((e) => {
    tableReady = null
    throw e
  })
  return tableReady
}

function slugify(s) {  return (
    String(s)
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40) || 'group'
  )
}

// Admin membership for a group = the creator (auto) plus anyone promoted.
// New-style data stores stable user ids; old rows store display names, which
// we keep matching ONLY as a legacy fallback so pre-existing demo groups still
// work. All write paths use the server session id, never a client-supplied name.
// Admin membership list for a group. The array holds *stable user ids* when
// available and legacy display names for rows created before ids were tracked.
// The creator id (createdById) is authoritative and always included.
function parseMembers(raw, createdById) {
  const set = new Set()
  if (createdById) set.add(String(createdById))
  try {
    const arr = JSON.parse(raw || '[]')
    if (Array.isArray(arr)) arr.forEach((m) => m && set.add(String(m)))
  } catch {}
  return [...set]
}

// Rough check: is this an opaque user id (Prisma cuid or the demo mock id)
// rather than a human-chosen display name?
export function isUserId(v) {
  const s = String(v || '')
  return /^mock-user-/.test(s) || /^c[a-z0-9]{20,}$/.test(s)
}

// True when `actor` (server session: {id, name}) is a group admin. Stable ids
// are authoritative; a name match is tolerated only for legacy rows so someone
// can't claim admin by reusing a display name after the data is id-based.
export function isAdminOf(actor, admins) {
  if (!actor || !Array.isArray(admins)) return false
  if (actor.id && admins.includes(String(actor.id))) return true
  return Boolean(actor.name && !admins.some(isUserId) && admins.includes(actor.name))
}

export async function listGroups() {
  const p = getPrisma()
  if (p) {
    try {
      await ensureTable(p)
      const rows = await p.communityGroup.findMany({ orderBy: { createdAt: 'asc' } })
      // Real member counts: the union of everyone who ever posted in the group
      // (stable id when known, else the display name for legacy rows) plus the
      // people recorded as members/admins. The stored `members` list alone
      // undercounts, and posters alone ignore joiners who never chatted.
      const posters = new Map()
      try {
        const raw = await p.$queryRaw`
          SELECT "category", COALESCE(NULLIF("userId", ''), "name") AS "who"
          FROM "CommunityMessage"`
        for (const r of raw) {
          const who = String(r.who || '').trim()
          if (!who) continue
          const s = posters.get(String(r.category)) || new Set()
          s.add(who)
          posters.set(String(r.category), s)
        }
      } catch { }
      // How many of those people are online right now (seen in the last 60 s).
      const onlineCounts = new Map()
      try {
        const raw = await p.$queryRaw`
          SELECT "category", COUNT(*) AS "n"
          FROM "Presence"
          WHERE "lastSeenAt" > NOW() - INTERVAL '60 seconds'
          GROUP BY "category"`
        for (const r of raw) onlineCounts.set(String(r.category), Number(r.n) || 0)
      } catch { }
      const custom = rows
        .filter((r) => r.createdBy)
        .map((r) => {
          const members = parseMembers(r.members, r.createdById)
          const set = posters.get(r.key) || new Set()
          for (const m of members) {
            const w = String(m || '').trim()
            if (w) set.add(w)
          }
          return {
            key: r.key,
            name: r.name,
            createdBy: r.createdBy || null,
            createdById: r.createdById || null,
            members,
            memberCount: set.size,
            online: onlineCounts.get(r.key) || 0,
            custom: true,
          }
        })
      return custom
    } catch { }
  }
  return []
}

// Detect profanity spelled out across many short messages ("f" + "u" + "c" +
// "k"). Each message alone is innocent, but when concatenated the fragments
// form a blocked term. Only very short "fragment" messages take part, and the
// blocklist match is word-boundary based, so ordinary sentences never
// accidentally combine into a slur.
export async function checkSequentialAbuse(userId, category, currentText) {
  const p = getPrisma()
  if (!userId || !category || !p) return { ok: true }
  try {
    const { normalize, moderate } = await import('@/lib/moderate')
    const rows = await p.communityMessage.findMany({
      where: { userId, category },
      orderBy: { createdAt: 'desc' },
      take: 5,
      select: { message: true },
    })
    const texts = [...rows.map((r) => r.message || '').reverse(), String(currentText || '')]
    const tight = texts
      .map(normalize)
      .filter((n) => n && n.length <= 3)
      .join('')
    if (!tight) return { ok: true }
    return moderate(tight).ok ? { ok: true } : { ok: false }
  } catch {
    return { ok: true }
  }
}

// Suggested communities (policy areas) a citizen can join.
export function getRecommended() {
  return SUGGESTED_COMMUNITIES.map((name) => ({ key: slugify(name), name }))
}

// Resolve a community's display name from its key (for content moderation that
// needs the topic, e.g. judging whether an image is relevant to the group).
export async function getGroupName(category) {
  const rec = getRecommended().find((g) => g.key === category)
  if (rec?.name) return rec.name
  const p = getPrisma()
  if (p) {
    try {
      await ensureTable(p)
      const row = await p.communityGroup.findUnique({ where: { key: category }, select: { name: true } })
      if (row?.name) return row.name
    } catch { }
  }
  return category || 'civic welfare'
}

export async function createGroup(name, createdBy, createdById) {
  const clean = String(name || '').trim().slice(0, 60)
  if (!clean) return null
  let key = slugify(clean)
  const p = getPrisma()
  if (p) {
    try {
      await ensureTable(p)
      let candidate = key
      let n = 1
      // Guarantee a unique key without throwing on collisions.
      // eslint-disable-next-line no-constant-condition
      while (true) {
        const existing = await p.communityGroup.findUnique({ where: { key: candidate } })
        if (!existing) break
        n += 1
        candidate = `${key}-${n}`
      }
      key = candidate
      const initialMembers = createdById || createdBy || null
      const row = await p.communityGroup.create({ data: { key, name: clean, createdBy: createdBy || null, createdById: createdById || null, members: initialMembers ? JSON.stringify([initialMembers]) : null } })
      return { key: row.key, name: row.name, createdBy: row.createdBy || null, createdById: row.createdById || null, members: parseMembers(row.members, row.createdById), custom: true, isAdmin: Boolean(createdById) || Boolean(createdBy) }
    } catch { }
  }
  // Fallback (not persisted) — keeps the demo functional without a database.
  key = `${key}-${Date.now().toString(36)}`
  const fbMembers = createdById || createdBy || null
  return { key, name: clean, createdBy: createdBy || null, createdById: createdById || null, members: fbMembers ? [fbMembers] : [], custom: true, isAdmin: Boolean(createdById) || Boolean(createdBy) }
}

// Create a community for a problem if it doesn't exist yet (the first reporter
// becomes the creator/admin), otherwise join the existing community for that
// same problem (adding the reporter to the members list).
export async function joinOrCreateGroup(name, userName, userId) {
  const clean = String(name || '').trim().slice(0, 60)
  if (!clean) return null
  const p = getPrisma()
  let key = slugify(clean)
  if (p) {
    try {
      await ensureTable(p)
      const existing = await p.communityGroup.findUnique({ where: { key } })
      if (existing) {
        // Use the stable id when available so the members list is trustworthy;
        // otherwise fall back to the display name for legacy rows.
        const memberKey = userId || userName
        const createdById = existing.createdById
        const admins = parseMembers(existing.members, createdById)
        if (memberKey && !admins.includes(String(memberKey))) {
          admins.push(String(memberKey))
          await p.communityGroup.update({ where: { key }, data: { members: JSON.stringify(admins) } })
        }
        return {
          key: existing.key,
          name: existing.name,
          createdBy: existing.createdBy || null,
          createdById: createdById || null,
          members: admins,
          custom: true,
          isNew: false,
          isAdmin: false,
        }
      }
      const initialMembers = userId || userName || null
      const row = await p.communityGroup.create({ data: { key, name: clean, createdBy: userName || null, createdById: userId || null, members: initialMembers ? JSON.stringify([initialMembers]) : null } })
      return { key: row.key, name: row.name, createdBy: row.createdBy || null, createdById: row.createdById || null, members: parseMembers(row.members, row.createdById), custom: true, isNew: true, isAdmin: true }
    } catch { }
  }
  return { key, name: clean, createdBy: userName || null, createdById: userId || null, members: userId || userName ? [String(userId || userName)] : [], custom: true, isNew: true, isAdmin: Boolean(userId || userName) }
}

// Raw (viewer-independent) chat snapshot used to serve polls from the shared
// data cache. Presence is deliberately NOT included — it must stay live.
async function loadRawChat(p, category) {
  const [grp, rows] = await Promise.all([
    p.communityGroup.findUnique({ where: { key: category } }),
    p.communityMessage.findMany({
      where: { category },
      orderBy: { createdAt: 'asc' },
      take: 100,
    }),
  ])
  const reactions = rows.length ? await rawReactions(p, category) : []
  return {
    admins: grp ? parseMembers(grp.members, grp.createdById) : [],
    createdById: grp?.createdById || null,
    rows: rows.map((r) => ({
      id: r.id,
      name: r.name,
      message: r.message,
      attachment: r.attachment && r.attachment.length <= 2000000 ? r.attachment : null,
      userId: r.userId || null,
      at: r.createdAt.getTime(),
      hiddenFor: JSON.parse(r.hiddenFor || '[]'),
    })),
    reactions,
  }
}

async function getRawChat(p, category) {
  try {
    const { unstable_cache } = await import('next/cache').catch(() => ({ unstable_cache: null }))
    if (unstable_cache) {
      return await unstable_cache(
        () => loadRawChat(p, category),
        ['chat-raw', category],
        { revalidate: 3, tags: [`chat:${category}`] }
      )()
    }
  } catch { }
  return loadRawChat(p, category)
}

export async function getMessages(category, viewerP) {
  // The viewer (session decode) and the cached chat payload are independent, so
  // they run concurrently — the session is only needed for the per-viewer
  // hiddenFor/reaction-mine filtering at the end.
  const p = getPrisma()
  let admins = []
  let createdById = null
  const viewer = await Promise.resolve(viewerP)
  const viewerKey = viewer?.id || viewer?.name || ''
  if (p) {
    try {
      const [raw, presence] = await Promise.all([
        ensureTable(p).then(() => getRawChat(p, category)),
        getPresence(category),
      ])
      admins = raw.admins
      createdById = raw.createdById
      if (!raw.rows.length) return { messages: [], admins, createdById, presence }
      // Viewer-aware filtering + reaction "mine" flags applied per viewer after
      // the shared cache, so delete-for-me and reactions stay correct for each
      // person even though the raw payload is cached.
      const visible = raw.rows.filter((r) => !viewerKey || !r.hiddenFor.includes(viewerKey))
      const reactions = {}
      for (const r of raw.reactions) {
        const mid = r.messageId
        if (!reactions[mid]) reactions[mid] = {}
        const e = String(r.emoji || '')
        const sum = (reactions[mid][e] = reactions[mid][e] || { count: 0, mine: false })
        sum.count += 1
        if (!sum.mine && viewerKey && String(r.userId || r.name || '') === viewerKey) sum.mine = true
      }
      return {
        messages: visible.map((r) => ({
          id: r.id,
          name: r.name,
          message: r.message,
          attachment: r.attachment,
          userId: r.userId,
          at: r.at,
          reactions: reactions[r.id] || {},
        })),
        admins,
        createdById,
        presence,
      }
    } catch { }
  }
  const all = (memory[category] || []).slice().sort((a, b) => a.at - b.at)
  const visible = viewerKey ? all.filter((m) => !Array.isArray(m.hiddenFor) || !m.hiddenFor.includes(viewerKey)) : all
  const reactions = reactionsForMemory(category, viewerKey, viewer?.id)
  return {
    messages: visible.map((m) => ({
      ...m,
      attachment: m.attachment && String(m.attachment).length <= 2000000 ? m.attachment : null,
      reactions: reactions[m.id] || {},
    })),
    admins,
    createdById,
    presence: await getPresence(category),
  }
}

export async function addMessage(category, name, message, attachment, userId) {
  const cleanMessage = String(message || '').slice(0, 500)
  const cleanName = String(name || '').slice(0, 80) || 'Anonymous'
  const cleanAttachment = attachment ? String(attachment).slice(0, 1431655800) : null

  const p = getPrisma()
  if (p) {
    try {
      await ensureTable(p)
      const row = await p.communityMessage.create({
        data: { category, name: cleanName, message: cleanMessage, attachment: cleanAttachment, userId: userId || null },
      })
      bustChatCache(category)
      return { id: row.id, name: row.name, message: row.message, attachment: row.attachment || null, userId: row.userId || null, at: row.createdAt.getTime() }
    } catch (e) {
      dbError = String((e && e.message) || e)
    }
  }

  // Fallback: keep in memory (not permanent) so the demo still functions.
  if (!memory[category]) memory[category] = []
  const msg = { id: 'u' + ++memCounter, name: cleanName, message: cleanMessage, attachment: cleanAttachment, userId: userId || null, hiddenFor: [], at: Date.now() }
  memory[category].push(msg)
  if (memory[category].length > 200) memory[category] = memory[category].slice(-200)
  return msg
}

// Record a user-submitted report on a chat message (or the sender of one).
// Stored for moderator review; nothing happens automatically until a human or
// future rules decide. Returns false when the storage back-end is unavailable.
export async function addChatReport(reporterId, targetId, messageId, reason) {
  const p = getPrisma()
  if (!p) return false
  try {
    await ensureTable(p)
    await p.chatReport.create({
      data: {
        reporterId: String(reporterId || '').slice(0, 120),
        targetId: String(targetId || '').slice(0, 120),
        messageId: String(messageId || '') || null,
        reason: String(reason || 'other').slice(0, 40),
      },
    })
    return true
  } catch (e) {
    dbError = String((e && e.message) || e)
    return false
  }
}

// Delete a message. `actor` = { id, name } of the logged-in user.
// mode: 'everyone' (hard delete — author or group admin only)
//       'me'        (soft delete — hide from this user only, everyone can do it)
export async function deleteMessage(id, actor, mode) {
  const actorKey = actor?.id || actor?.name || ''
  const modeE = mode === 'me' ? 'me' : 'everyone'
  const p = getPrisma()
  if (p) {
    try {
      await ensureTable(p)
      const row = await p.communityMessage.findUnique({ where: { id } })
      if (!row) return false
      if (modeE === 'me') {
        // Soft delete — append actor key to hiddenFor.
        const hidden = new Set(JSON.parse(row.hiddenFor || '[]'))
        if (actorKey) hidden.add(actorKey)
        await p.$executeRawUnsafe(
          `UPDATE "CommunityMessage" SET "hiddenFor" = $1 WHERE "id" = $2`,
          JSON.stringify([...hidden]),
          id
        )
        bustChatCache(row.category)
        return true
      }
      // Hard delete for everyone — only the message author (or a group admin) may
      // delete someone's message. Regular members can always hide their own
      // view, but cannot remove a peer's message for the whole chat.
      const grp = await p.communityGroup.findUnique({ where: { key: row.category } })
      const admins = grp ? parseMembers(grp.members, grp.createdById) : []
      const isOwner = (row.userId && actor?.id && row.userId === actor.id) || (!row.userId && row.name === actor?.name)
      const isAdmin = isAdminOf(actor, admins)
      if (!isOwner && !isAdmin) return false
      await p.communityMessage.delete({ where: { id } })
      bustChatCache(row.category)
      return true
    } catch { }
  }
  // In-memory fallback (author or admin can hard-delete; anyone can hide for self).
  for (const cat in memory) {
    const arr = memory[cat]
    const idx = arr.findIndex((m) => m.id === id)
    if (idx === -1) continue
    const row = arr[idx]
    if (modeE === 'me') {
      if (!actorKey) return false
      row.hiddenFor = row.hiddenFor || []
      row.hiddenFor.push(actorKey)
      return true
    }
    if (!actor?.id) return false
    const isOwner = (row.userId && row.userId === actor?.id) || (!row.userId && row.name === actor?.name)
    if (!isOwner) return false
    arr.splice(idx, 1)
    return true
  }
  return false
}

// ---------------------------------------------------------------------------
// Live presence — which members are online in a chat and who is typing.
// The client heartbeats on every GET poll, so "online" is simply "seen in the
// last 60 seconds"; typing is a short-lived "until" timestamp.
// ---------------------------------------------------------------------------

export const REACTION_EMOJIS = ['👍', '❤️', '😄', '😢', '😮', '🎉']

const presenceMemory = new Map() // `${category}:${uid}` -> { name, lastSeenAt, typingUntil }
const reactionMemory = new Map() // `${category}:${messageId}` -> [{ key, emoji }]
const touchGate = new Map()       // `${category}:${uid}` -> last heartbeated at (ms)

function presenceKey(category, actor) {
  return `${category}:${actor?.id || actor?.name || ''}`
}

export async function touchPresence(category, actor) {
  const cleanCat = String(category || '').slice(0, 80)
  const cleanName = String(actor?.name || 'Anonymous').slice(0, 80)
  const uid = actor?.id || null
  const reply = { name: cleanName, userId: uid || null, isOnline: true, typing: false }
  const p = getPrisma()
  if (p && cleanCat && (uid || cleanName)) {
    // Heartbeats arrive every few seconds from every open chat tab, but the
    // online window is 60 s — so one DB write every ~25 s per viewer is plenty.
    const gateKey = `${cleanCat}:${uid || cleanName}`
    const now = Date.now()
    if ((touchGate.get(gateKey) || 0) > now - 25000) return reply
    touchGate.set(gateKey, now)
    try {
      await ensureTable(p)
      const existing = await p.presence.findFirst({ where: { category: cleanCat, userId: uid || cleanName } })
      if (existing) {
        // Heartbeats arrive every few seconds from every open chat tab. Only
        // write when the row is stale (>30 s) or the name changed, so polling
        // stays read-mostly and cheap.
        const last = new Date(existing.lastSeenAt).getTime()
        if (Date.now() - last >= 30000 || existing.name !== cleanName) {
          await p.presence.update({ where: { id: existing.id }, data: { lastSeenAt: new Date(), name: cleanName } })
          bustPresenceCache(cleanCat)
        }
      } else {
        await p.presence.create({ data: { category: cleanCat, name: cleanName, userId: uid, lastSeenAt: new Date() } })
        bustPresenceCache(cleanCat)
      }
    } catch { }
  }
  return reply
}

export async function setTyping(category, actor, typing) {
  const cleanCat = String(category || '').slice(0, 80)
  const cleanName = String(actor?.name || 'Anonymous').slice(0, 80)
  const uid = actor?.id || null
  const until = typing ? new Date(Date.now() + 8000) : null
  const p = getPrisma()
  if (p && cleanCat && (uid || cleanName)) {
    try {
      await ensureTable(p)
      const existing = await p.presence.findFirst({ where: { category: cleanCat, userId: uid || cleanName } })
      if (existing) {
        await p.presence.update({ where: { id: existing.id }, data: { typingUntil: until, lastSeenAt: new Date() } })
      } else {
        await p.presence.create({ data: { category: cleanCat, name: cleanName, userId: uid, typingUntil: until, lastSeenAt: new Date() } })
      }
      bustPresenceCache(cleanCat)
    } catch { }
  }
  presenceMemory.set(presenceKey(cleanCat, { id: uid, name: cleanName }), { name: cleanName, lastSeenAt: Date.now(), typingUntil: until ? until.getTime() : null })
  return true
}

async function cachedPresence(p, cleanCat) {
  try {
    const { unstable_cache } = await import('next/cache')
    if (!unstable_cache) return null
    return await unstable_cache(
      async () => {
        const rows = await p.presence.findMany({ where: { category: cleanCat } })
        const now = Date.now()
        return rows
          .map((r) => {
            const last = new Date(r.lastSeenAt).getTime()
            const typingUntil = r.typingUntil ? new Date(r.typingUntil).getTime() : 0
            return {
              name: r.name || 'Anonymous',
              userId: r.userId || null,
              isOnline: now - last < 60_000,
              typing: typingUntil > now,
            }
          })
          .filter((r) => r.isOnline)
      },
      ['presence', cleanCat],
      { revalidate: 2, tags: [`presence:${cleanCat}`] }
    )()
  } catch { return null }
}

export async function getPresence(category) {
  const cleanCat = String(category || '').slice(0, 80)
  const p = getPrisma()
  if (p) {
    try {
      await ensureTable(p)
      const cached = await cachedPresence(p, cleanCat)
      if (cached) return cached
      // Fallback: live query when the cache layer is unavailable.
      const rows = await p.presence.findMany({ where: { category: cleanCat } })
      const now = Date.now()
      return rows
        .map((r) => {
          const last = new Date(r.lastSeenAt).getTime()
          const typingUntil = r.typingUntil ? new Date(r.typingUntil).getTime() : 0
          return {
            name: r.name || 'Anonymous',
            userId: r.userId || null,
            isOnline: now - last < 60_000,
            typing: typingUntil > now,
          }
        })
        .filter((r) => r.isOnline)
    } catch { }
  }
  // In-memory fallback.
  const out = []
  const now = Date.now()
  for (const [key, val] of presenceMemory.entries()) {
    if (!key.startsWith(`${cleanCat}:`)) continue
    if (now - (val.lastSeenAt || 0) < 60_000) {
      out.push({ name: val.name, userId: null, isOnline: true, typing: Boolean(val.typingUntil && val.typingUntil > now) })
    }
  }
  return out
}

// Toggle a reaction on a message by one user. Returns the new reaction summary.
export async function toggleReaction(category, messageId, emoji, actor) {
  const cleanCat = String(category || '').slice(0, 80)
  const cleanId = String(messageId || '').slice(0, 80)
  const cleanEmoji = REACTION_EMOJIS.includes(String(emoji)) ? String(emoji) : null
  const cleanName = String(actor?.name || 'Anonymous').slice(0, 80)
  const uid = actor?.id || null
  const key = uid || cleanName
  if (!cleanCat || !cleanId || !cleanEmoji || !key) return false
  const p = getPrisma()
  if (p) {
    try {
      await ensureTable(p)
      const existing = await p.messageReaction.findFirst({ where: { category: cleanCat, messageId: cleanId, emoji: cleanEmoji, userId: uid || cleanName } })
      if (existing) {
        await p.messageReaction.delete({ where: { id: existing.id } })
      } else {
        await p.messageReaction.create({ data: { category: cleanCat, messageId: cleanId, emoji: cleanEmoji, userId: uid, name: cleanName } })
      }
      bustChatCache(cleanCat)
      return true
    } catch { }
  }
  // In-memory fallback.
  const rk = `${cleanCat}:${cleanId}`
  const list = reactionMemory.get(rk) || []
  const idx = list.findIndex((r) => r.key === key && r.emoji === cleanEmoji)
  if (idx >= 0) list.splice(idx, 1)
  else list.push({ key, emoji: cleanEmoji, name: cleanName })
  reactionMemory.set(rk, list)
  return true
}

// Build a compact per-message reaction summary given the viewer's identity.
function summarizeReactions(reactions, viewerKey, userId) {
  const out = {}
  const myKey = userId || viewerKey || ''
  for (const r of reactions || []) {
    const e = String(r.emoji || '')
    if (!out[e]) out[e] = { count: 0, mine: false }
    out[e].count += 1
    if (!out[e].mine && myKey && String(r.userId || r.name || '') === myKey) out[e].mine = true
  }
  return out
}

async function reactionsForCategory(p, category, viewerKey, userId) {
  const rows = await rawReactions(p, category)
  const map = {}
  for (const r of rows) {
    const mid = r.messageId
    if (!map[mid]) map[mid] = []
    map[mid].push(r)
  }
  const out = {}
  for (const mid in map) out[mid] = summarizeReactions(map[mid], viewerKey, userId)
  return out
}

async function rawReactions(p, category) {
  try {
    return await p.messageReaction.findMany({ where: { category } })
  } catch {
    return []
  }
}

// Invalidate the shared chat cache after any write so fresh messages, deletes
// and reactions appear quickly for every viewer.
async function bustChatCache(category) {
  try {
    const { revalidateTag } = await import('next/cache')
    revalidateTag(`chat:${String(category || '').slice(0, 80)}`)
  } catch { }
}

async function bustPresenceCache(category) {
  try {
    const { revalidateTag } = await import('next/cache')
    revalidateTag(`presence:${String(category || '').slice(0, 80)}`)
  } catch { }
}

function reactionsForMemory(category, viewerKey, userId) {
  const out = {}
  for (const [rk, list] of reactionMemory.entries()) {
    if (!rk.startsWith(`${category}:`)) continue
    const mid = rk.slice(category.length + 1)
    const mapped = list.map((r) => ({ userId: null, name: r.key, emoji: r.emoji }))
    out[mid] = summarizeReactions(mapped, viewerKey, userId)
  }
  return out
}

// Promote a member to admin. `actor` = { id, name } of the acting (already)
// admin; `target` = { name, id? } of the person being promoted. When an id is
// unavailable for the target (legacy rows), the display name is stored but the
// acting admin is always authorized by their stable server session id.
export async function promoteAdmin(key, target, actor) {
  const p = getPrisma()
  if (!p) return false
  try {
    await ensureTable(p)
    const grp = await p.communityGroup.findUnique({ where: { key } })
    if (!grp) return false
    const admins = parseMembers(grp.members, grp.createdById)
    // Only an existing admin (by stable id) can promote someone to admin.
    if (!isAdminOf(actor, admins)) return false
    const targetKey = target?.id || target?.name
    if (!targetKey) return false
    if (admins.includes(String(targetKey))) return admins
    admins.push(String(targetKey))
    await p.communityGroup.update({ where: { key }, data: { members: JSON.stringify(admins) } })
    return admins
  } catch { }
  return false
}

// The chat display name is stored server-side, keyed to the authenticated user
// id, so the name shown next to a message can never be forged from the client
// (e.g. by editing the request in DevTools). falls back to the session name.
const chatNameCache = new Map() // userId -> { name, at }

export async function getChatName(userId) {
  if (!userId) return null
  const hit = chatNameCache.get(userId)
  if (hit && Date.now() - hit.at < 30_000) return hit.name
  const p = getPrisma()
  if (p) {
    try {
      await ensureTable(p)
      const row = await p.chatName.findUnique({ where: { userId } })
      if (row?.name) {
        chatNameCache.set(userId, { name: row.name, at: Date.now() })
        return row.name
      }
    } catch { }
  }
  return null
}

export async function setChatName(userId, name) {
  const clean = String(name || '').trim().slice(0, 40)
  if (!userId || !clean) return null
  if (chatNameCache.has(userId)) chatNameCache.delete(userId)
  const p = getPrisma()
  if (p) {
    try {
      await ensureTable(p)
      await p.chatName.upsert({
        where: { userId },
        update: { name: clean, updatedAt: new Date() },
        create: { userId, name: clean },
      })
      return clean
    } catch { }
  }
  return null
}

// Chunked attachment upload. Files above a couple of MB cannot be sent in one
// request (platform body-size limits), so the client streams the file in
// ~2 MB base64 chunks and we reassemble server-side. Chunks are staged in a
// scratch table owned by the uploader, then the finished data URL is stashed in
// a `ChatAttachment` row that the message POST consumes once.
const MAX_ATTACHMENT_B64 = 1431655800 // base64 of a ~1 GiB file

export async function startChunkedUpload(userId) {
  const p = getPrisma()
  if (!p) return null
  try {
    await ensureTable(p)
    await p.uploadChunk.deleteMany({ where: { uploadId: userId } })
    // Prune stale chunks (older than an hour) to keep the scratch table small.
    await p.uploadChunk.deleteMany({
      where: { createdAt: { lt: new Date(Date.now() - 3600_000) } },
    })
    await p.chatAttachment.deleteMany({
      where: { createdAt: { lt: new Date(Date.now() - 3600_000) } },
    })
    return 'u' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8)
  } catch { return null }
}

export async function storeChunk(uploadId, userId, idx, data) {
  const p = getPrisma()
  if (!p || !uploadId || !data) return false
  try {
    await ensureTable(p)
    const rows = await p.uploadChunk.findMany({ where: { uploadId }, select: { idx: true, data: true } })
    const soFar = rows.reduce((n, r) => n + r.data.length, 0)
    if (soFar + data.length > MAX_ATTACHMENT_B64) return false
    const maxIdx = rows.reduce((m, r) => Math.max(m, r.idx), -1)
    if (idx !== 0 && maxIdx !== idx - 1) return false
    await p.uploadChunk.create({ data: { uploadId, idx, data } })
    return true
  } catch { return false }
}

export async function finishChunkedUpload(uploadId, userId, mime, name) {
  const p = getPrisma()
  if (!p || !uploadId) return null
  try {
    await ensureTable(p)
    const rows = await p.uploadChunk.findMany({
      where: { uploadId },
      orderBy: { idx: 'asc' },
    })
    if (!rows.length) return null
    const base64 = rows.map((r) => r.data).join('')
    if (base64.length > MAX_ATTACHMENT_B64) return null
    const id = 'att-' + Math.random().toString(36).slice(2, 12)
    const size = Math.floor((base64.length / 4) * 3)
    const data = `${mime && /^image\/[a-z0-9.+-]+$/i.test(mime) ? mime : 'image/jpeg'};base64,${base64}`
    await p.uploadChunk.deleteMany({ where: { uploadId } })
    await p.chatAttachment.create({
      data: { id, userId, data, mime: mime || 'image/jpeg', name: name || null, size },
    })
    return { attachmentId: id, size }
  } catch { return null }
}

// Read a staged attachment without retiring it (used for the safety scan).
export async function peekChatAttachment(id, userId) {
  const p = getPrisma()
  if (!p || !id) return null
  try {
    await ensureTable(p)
    const row = await p.chatAttachment.findUnique({ where: { id } })
    if (!row || row.userId !== userId) return null
    return { data: row.data, size: row.size }
  } catch { return null }
}

// Retire a staged attachment once (get + delete) — used by the message POST.
export async function takeChatAttachment(id, userId) {
  const p = getPrisma()
  if (!p || !id) return null
  try {
    await ensureTable(p)
    const row = await p.chatAttachment.findUnique({ where: { id } })
    if (!row || row.userId !== userId) return null
    await p.chatAttachment.delete({ where: { id } }).catch(() => {})
    return { data: row.data, size: row.size }
  } catch { return null }
}
