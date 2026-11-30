import { NextResponse } from 'next/server'
import { getSessionIdentity } from '@/lib/session'
import { getMessages, addMessage, deleteMessage, dbError } from '@/lib/community'
import { scanAttachment } from '@/lib/scan'
import { addStrike, isUserBanned } from '@/lib/strikes'
import { enforceRateLimit } from '@/lib/rateLimit'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'
export const maxDuration = 60
export const preferredRegion = ['bom1', 'sin1', 'iad1']

export async function GET(req) {
  const category = new URL(req.url).searchParams.get('category') || ''
  // Session decode, the message payload and the presence heartbeat all run in
  // parallel — only the per-viewer filter waits on the session.
  const sessionP = getSessionIdentity()
  const dataP = getMessages(category, sessionP)
  const touchP = sessionP.then(async (viewer) => {
    if (viewer?.id && category) {
      const { getChatName, touchPresence } = await import('@/lib/community')
      const displayName = (await getChatName(viewer.id)) || viewer.name || 'Anonymous'
      await touchPresence(category, { id: viewer.id, name: displayName })
    }
  })
  const data = await dataP
  await touchP
  const debug = req.nextUrl.searchParams.get('debug') === '1'
  return NextResponse.json({
    messages: data.messages,
    admins: data.admins || [],
    createdById: data.createdById || null,
    presence: data.presence || [],
    ...(debug ? { dbError } : {}),
  })
}

export async function DELETE(req) {
  const limited = enforceRateLimit(req, { key: 'community-delete', limit: 30, windowMs: 60_000 })
  if (limited) return limited
  let body = {}
  try { body = await req.json() } catch { }
  const id = String(body.id || '').trim()
  const mode = String(body.mode || 'everyone').trim()
  const actor = await getSessionIdentity()
  if (!id || !actor?.id) {
    return NextResponse.json({ error: 'Sign in to delete messages.' }, { status: 401 })
  }
  const ok = await deleteMessage(id, actor, mode)
  if (!ok) {
    return NextResponse.json({ error: 'Message not found, or you can only delete your own messages.' }, { status: 403 })
  }
  return NextResponse.json({ ok: true })
}

export async function PATCH(req) {
  const limited = enforceRateLimit(req, { key: 'community-admin', limit: 30, windowMs: 60_000 })
  if (limited) return limited
  let body = {}
  try { body = await req.json() } catch { }
  const key = String(body.key || '').trim()
  const name = String(body.name || '').trim()          // who's being promoted
  const targetId = String(body.targetId || '').trim()  // their stable user id (if known)
  const actor = await getSessionIdentity()
  if (!key || !name || !actor?.id || !actor?.name) {
    return NextResponse.json({ error: 'Insider authorize admin actions. Sign in first.' }, { status: 401 })
  }
  const { promoteAdmin } = await import('@/lib/community')
  const admins = await promoteAdmin(key, { name, id: targetId || null }, actor)
  if (!admins) {
    return NextResponse.json({ error: 'Only an admin can promote others, or the group was not found.' }, { status: 403 })
  }
  return NextResponse.json({ ok: true, admins })
}

const BAN_STEP_MINUTES = 5

export async function POST(req) {
  const limited = enforceRateLimit(req, { key: 'community-post', limit: 20, windowMs: 60_000 })
  if (limited) return limited
  let body = {}
  try {
    body = await req.json()
  } catch { }

  const category = String(body.category || '').trim()
  const actor = await getSessionIdentity()
  // Peer Connect writes require a signed-in session so identity and display
  // names come from the server (never from edited requests / DevTools).
  if (!actor?.id) {
    return NextResponse.json({ error: 'Sign in to post messages in a community.' }, { status: 401 })
  }
  const userId = actor.id
  const message = String(body.message || '').trim()
  const attachmentId = String(body.attachmentId || '').trim()
  let attachment = body.attachment ? String(body.attachment) : null
  let wasStaged = false
  if (!attachment && attachmentId) {
    // Large attachments travel through the chunked /api/upload flow and are
    // referenced by id. The staged file was already scanned & size-checked.
    const { takeChatAttachment } = await import('@/lib/community')
    const staged = await takeChatAttachment(attachmentId, userId)
    if (!staged) {
      return NextResponse.json(
        { error: 'Uploaded file not found or expired. Please attach the file again.' },
        { status: 400 }
      )
    }
    attachment = staged.data
    wasStaged = true
  }

  // Display name is server-authoritative: a client-supplied `name` is ignored
  // for attribution so nobody can spoof another citizen via Inspect.
  const { getChatName } = await import('@/lib/community')
  const name = (await getChatName(userId)) || actor.name

  if (!category || (!message && !attachment)) {
    return NextResponse.json({ error: 'Category and a message or attachment are required.' }, { status: 400 })
  }

  // Cap attachment size *before* decoding/scans so a client cannot force a
  // huge in-memory base64 decode on every request (memory DoS). Bound matches
  // a ~1 GB file; multi-MB files come through the chunked /api/upload path.
  if (attachment && String(attachment).length > 1431655800) {
    return NextResponse.json({ error: 'Attachments must be under 1 GB.' }, { status: 413 })
  }

  const { getPrisma } = await import('@/lib/prisma')
  const { ensureDb } = await import('@/lib/dbBootstrap')
  const p = getPrisma()
  if (p) await ensureDb(p)

  // Permanently banned users cannot post at all.
  if (userId && await isUserBanned(userId)) {
    return NextResponse.json({ error: 'Your account has been permanently banned.' }, { status: 403 })
  }

  // Antivirus scan on any attachment before storing. Malicious files give a
  // strike; three strikes = permanent ban. (Files uploaded via the chunked
  // flow were already scanned at /api/upload/finish.)
  if (attachment && !wasStaged) {
    const scan = await scanAttachment(attachment)
    if (!scan.safe) {
      const strike = await addStrike(userId, scan.verdict || 'malicious file', name)
      const msg = strike.banned
        ? 'Your account has been permanently banned for uploading malicious files.'
        : `The file was blocked as suspicious. This is strike ${strike.strikeCount} of 3.`
      return NextResponse.json({ error: msg }, { status: 403 })
    }
  }

  // Text, display-name and image moderation are independent LLM calls — run
  // them together so cold-start latency does not stack past the time limit.
  const { moderateAsync } = await import('@/lib/moderate')
  const { moderateImage } = await import('@/lib/scan')
  const { getGroupName } = await import('@/lib/community')
  const msgCheck = message ? moderateAsync(message) : Promise.resolve({ ok: true })
  const nameCheck = name && name.toLowerCase() !== 'anonymous' ? moderateAsync(name) : Promise.resolve({ ok: true })
  const visCheck = attachment
    ? getGroupName(category).then((topic) => moderateImage(attachment, topic))
    : Promise.resolve(null)
  // Profanity spelled out across several short messages ("f","u","c","k").
  const seqCheck = message
    ? (await import('@/lib/community')).checkSequentialAbuse(userId, category, message)
    : { ok: true }
  const [vis] = await Promise.all([visCheck, msgCheck, nameCheck])

  if (message && (!msgCheck.ok || !seqCheck.ok)) {
    let banMsg = 'Your message could not be posted. Please keep the conversation respectful.'
    if (p) {
      const banKey = userId || name
      const existing = await p.chatBan.findUnique({ where: { userId: banKey } }).catch(() => null)
      const offenseCount = (existing?.offenseCount || 0) + 1
      const minutes = offenseCount * BAN_STEP_MINUTES
      await p.chatBan.upsert({
        where: { userId: banKey },
        update: {
          offenseCount,
          bannedUntil: new Date(Date.now() + minutes * 60000),
          reason: 'inappropriate',
          updatedAt: new Date(),
        },
        create: {
          userId: banKey,
          offenseCount,
          bannedUntil: new Date(Date.now() + minutes * 60000),
          reason: 'inappropriate',
        },
      })
      banMsg = `Inappropriate language is not allowed. You are banned from posting for ${minutes} minutes.`
    }
    return NextResponse.json({ error: banMsg }, { status: 403 })
  }

  // The display name is always shown now (no anonymous mode), so it must be
  // respectful too. Reject clearly inappropriate names.
  if (!nameCheck.ok) {
    return NextResponse.json(
      { error: 'Please choose a respectful display name.' },
      { status: 400 }
    )
  }

  // Visual moderation of image content. The model reports two different
  // problems with different consequences:
  //   - inappropriate (nudity / sexual / romantic / profanity / hate): an
  //     offense → strike; three strikes = permanent ban.
  //   - unrelated (a personal or celebratory photo that misses the topic): a
  //     soft "are you sure?" warning and the post is rejected, but the user is
  //     NOT punished — it is a first-time slip, not abuse.
  if (attachment && vis && !vis.safe) {
    if (vis.reason === 'unrelated') {
      const topic = await getGroupName(category).catch(() => null)
      const hint = topic
        ? `Are you sure this image is related to ${topic}? `
        : 'Are you sure this image is related to this community? '
      return NextResponse.json(
        { error: `${hint}Please share a relevant photo of the issue instead.` },
        { status: 400 }
      )
    }
    const strike = await addStrike(userId, vis.verdict || 'inappropriate image', name)
    const msg = strike.banned
      ? 'Your account has been permanently banned for repeatedly sharing inappropriate images.'
      : `${vis.verdict} This is strike ${strike.strikeCount} of 3.`
    return NextResponse.json({ error: msg }, { status: 403 })
  }

  // Clean message while actively banned → reject with remaining time. A
  // permanent ban (3 strikes) blocks forever even when bannedUntil is null.
  if (p) {
    const banKey = userId || name
    const ban = await p.chatBan.findUnique({ where: { userId: banKey } }).catch(() => null)
    if (ban) {
      if (ban.reason === 'permanently banned (3 strikes)') {
        return NextResponse.json(
          { error: 'You have been permanently banned for repeated violations.' },
          { status: 403 }
        )
      }
      if (ban?.bannedUntil && new Date(ban.bannedUntil).getTime() > Date.now()) {
        const mins = Math.max(1, Math.ceil((new Date(ban.bannedUntil).getTime() - Date.now()) / 60000))
        return NextResponse.json(
          { error: `You are temporarily banned from posting for ${mins} more minute${mins > 1 ? 's' : ''} due to inappropriate language.` },
          { status: 403 }
        )
      }
    }
  }

  const msg = await addMessage(category, name, message, attachment, userId)
  // Reset the poster's typing indicator now that a message was sent.
  if (userId) {
    const { setTyping } = await import('@/lib/community')
    await setTyping(category, { id: userId, name }, false)
  }
  return NextResponse.json({ ok: true, message: msg })
}
