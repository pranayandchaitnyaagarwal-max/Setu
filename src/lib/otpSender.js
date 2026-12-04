// Real OTP delivery via Twilio (SMS) and/or SMTP (email).
// Both are optional: if neither is configured, the caller falls back to demo mode
// (the OTP is returned to the client for display).

let nodemailer

// Mailboxes that are guaranteed not to exist (built-in demo citizens use
// @welfare.gov.in / @sabkaadhikar.com). Sending to them always bounces with
// "address not found", so in demo mode we short-circuit delivery and surface
// the code/flags instead of erroring.
const DEMO_DOMAINS = ['welfare.gov.in', 'sabkaadhikar.com', 'adhikar-setu.example', 'example.com', 'test.com', 'localhost']

export function isDemoAddress(email) {
  const domain = String(email || '').split('@')[1]?.toLowerCase() || ''
  return DEMO_DOMAINS.some((d) => domain === d || domain.endsWith('.' + d))
}

export function demoMode() {
  return process.env.DEMO_MODE === 'true'
}

export function smsConfigured() {
  return Boolean(
    process.env.TWILIO_ACCOUNT_SID &&
      process.env.TWILIO_AUTH_TOKEN &&
      process.env.TWILIO_PHONE_NUMBER
  )
}

export function emailConfigured() {
  return Boolean(
    process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS
  )
}

export function resendConfigured() {
  return Boolean(process.env.RESEND_API_KEY)
}

// Preferred email channel: Resend (transactional, delivers broadly) with a
// transparent fallback when it fails. Returns { ok, channel }.
export async function sendEmailResend({ to, subject, text, html }) {
  const key = process.env.RESEND_API_KEY
  if (!key) return { ok: false, channel: 'none' }
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: process.env.RESEND_FROM || 'Sabka Adhikar <onboarding@resend.dev>',
        to,
        subject,
        text,
        html,
      }),
    })
    return { ok: res.ok, channel: res.ok ? 'resend' : 'failed' }
  } catch {
    return { ok: false, channel: 'failed' }
  }
}

async function sendSms({ to, body }) {
  const { TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_PHONE_NUMBER } =
    process.env
  const url = `https://api.twilio.com/2010-04-01/Accounts/${TWILIO_ACCOUNT_SID}/Messages.json`
  const params = new URLSearchParams()
  params.append('To', to)
  params.append('From', TWILIO_PHONE_NUMBER)
  params.append('Body', body)
  const auth = Buffer.from(
    `${TWILIO_ACCOUNT_SID}:${TWILIO_AUTH_TOKEN}`
  ).toString('base64')
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${auth}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: params.toString(),
  })
  if (!res.ok) {
    const text = await res.text()
    throw new Error(`Twilio error: ${text}`)
  }
  return true
}

export async function sendEmail({ to, subject, text }) {
  if (!nodemailer) {
    const mod = await import('nodemailer')
    nodemailer = mod.default
  }
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: Number(process.env.SMTP_PORT || 587) === 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  })
  await transporter.sendMail({
    from: process.env.SMTP_FROM || process.env.SMTP_USER,
    to,
    subject,
    text,
  })
  return true
}

// Delivers the OTP. Returns { delivered, channel }.
// channel is 'sms' | 'email' | 'demo'.
export async function deliverOtp({ phone, email, otp }) {
  const message =
    `Your Sabka Adhikar verification OTP is ${otp}. It is valid for 5 minutes. Do not share it with anyone.`

  // Fictional demo mailboxes have no real inbox (no MX), so real SMTP/Twilio
  // delivery would always bounce with "address not found". Surface the OTP to
  // the client so the two-step flow stays fully usable for simulated citizens.
  if (email && isDemoAddress(email)) {
    return { delivered: false, channel: 'demo', demo: true }
  }

  if (phone && smsConfigured()) {
    try {
      await sendSms({ to: phone, body: message })
      return { delivered: true, channel: 'sms' }
    } catch (e) {
      // fall through to email / demo
    }
  }
  // Resend preferred, SMTP as fallback.
  if (email && resendConfigured()) {
    const r = await sendEmailResend({
      to: email,
      subject: 'Sabka Adhikar OTP Verification',
      text: message,
    })
    if (r.ok) return { delivered: true, channel: 'email' }
  }
  if (email && emailConfigured()) {
    try {
      await sendEmail({
        to: email,
        subject: 'Sabka Adhikar OTP Verification',
        text: message,
      })
      return { delivered: true, channel: 'email' }
    } catch (e) {
      // fall through to demo
    }
  }
  return { delivered: false, channel: 'demo' }
}
