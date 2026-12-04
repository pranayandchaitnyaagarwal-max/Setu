import { NextResponse } from 'next/server'
import { enforceRateLimit } from '@/lib/rateLimit'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const escapeHtml = (value) =>
  String(value).replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[ch])

export async function POST(req) {
  const limited = enforceRateLimit(req, { key: 'invite', limit: 30, windowMs: 60_000 })
  if (limited) return limited
  let body = {}
  try {
    body = await req.json()
  } catch { }

  const emails = Array.isArray(body.emails)
    ? body.emails.map((e) => String(e || '').trim().toLowerCase()).filter((e) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e))
    : []
  let groupName = String(body.groupName || '').trim().slice(0, 120) || 'Sabka Adhikar community'
  let inviteLink = String(body.inviteLink || '').trim()
  // Who is sending the invitation — shown in the email so the recipient knows
  // who invited them and why the message is legitimate.
  const inviter = String(body.inviter || '').trim().slice(0, 80) || 'A citizen'

  if (!emails.length) {
    return NextResponse.json({ error: 'Enter at least one valid email address.' }, { status: 400 })
  }
  // Only allow http(s) links so the email can't be used to weaponize
  // javascript:/data: URLs, and neutralize any HTML embedded in the text.
  if (!/^https?:\/\//i.test(inviteLink)) {
    return NextResponse.json({ error: 'Invite link must be a valid http(s) URL.' }, { status: 400 })
  }

  const subject = `${inviter} invited you to the “${groupName}” community on Sabka Adhikar`
  const text = `${inviter} has invited you to be a part of the “${groupName}” group in Sabka Adhikar.

Sabka Adhikar is a citizen platform for welfare accountability. Join the conversation here:
${inviteLink}

If you weren't expecting this invitation, you can ignore this email.`
  const html = `
    <div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;padding:24px;border:1px solid #e5e7eb;border-radius:12px">
      <h2 style="color:#0f172a;margin:0 0 8px">Sabka Adhikar</h2>
      <p style="color:#334155;line-height:1.6">
        <strong>${escapeHtml(inviter)}</strong> has invited you to be a part of the
        <strong>“${escapeHtml(groupName)}”</strong> group in Sabka Adhikar.
      </p>
      <p style="color:#334155;line-height:1.6">Sabka Adhikar is a secure, multilingual citizen platform for welfare accountability — report grievances, verify documents and get community help.</p>
      <p style="margin:20px 0">
        <a href="${escapeHtml(inviteLink)}" style="background:#0f172a;color:#ffffff;padding:12px 20px;border-radius:999px;text-decoration:none;font-weight:600">Join the community</a>
      </p>
      <p style="color:#888;font-size:12px;border-top:1px solid #e5e7eb;padding-top:12px">If you weren't expecting this invitation, you can ignore this email.</p>
    </div>`

  // 1) Prefer Resend (transactional mail). Falls back to SMTP, then to the
  // mailto link in the client when neither provider is configured.
  const { sendEmail, emailConfigured, resendConfigured, sendEmailResend, isDemoAddress } = await import('@/lib/otpSender')

  const sendToAll = async (sendOne) => {
    const results = []
    let lastError = null
    for (const to of emails) {
      // Fictional demo mailboxes have no real inbox (no MX); sending to them
      // always bounces with "address not found". Skip real delivery so the
      // invite flow still completes for simulated citizens.
      if (isDemoAddress(to)) {
        results.push({ to, ok: true, demo: true })
        continue
      }
      try {
        const r = await sendOne(to)
        if (r.ok) results.push({ to, ok: true })
        else {
          results.push({ to, ok: false, error: r.error })
          lastError = r.error
        }
      } catch (e) {
        results.push({ to, ok: false, error: e?.message || 'delivery error' })
        lastError = e?.message || 'delivery error'
      }
    }
    return { results, lastError }
  }

  const buildResult = ({ results, lastError }) => {
    const allOk = results.every((r) => r.ok)
    return NextResponse.json({
      ok: allOk,
      results,
      error: allOk ? null : (lastError || 'Could not send some invitations.'),
    })
  }

  if (resendConfigured()) {
    const delivery = await sendToAll(async (to) => {
      const r = await sendEmailResend({ to, subject, text, html })
      return r.ok ? { ok: true } : { ok: false, error: r.channel === 'failed' ? 'Resend delivery failed' : 'Resend not configured' }
    })
    if (delivery.results.every((r) => r.ok || r.demo)) return buildResult(delivery)
  }

  if (emailConfigured()) {
    const delivery = await sendToAll(async (to) => {
      try {
        await sendEmail({ to, subject, text })
        return { ok: true }
      } catch (e) {
        return { ok: false, error: e?.message || 'SMTP error' }
      }
    })
    return buildResult(delivery)
  }

  // No email provider configured — let the client fall back to a mailto link.
  return NextResponse.json({ ok: false, needsConfig: true, emails })
}
