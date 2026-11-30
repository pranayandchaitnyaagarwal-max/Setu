// Server-side email legitimacy validation.
//
// Beyond format checks we verify the domain actually has mail records (MX /
// A fallback) using Google's public DNS-over-HTTPS API — free, no key.
// For government addresses we also require the domain to exist AND to be a
// real gov.in/nic.in subdomain (many fakes use "gov.in" directly with a fake
// local part, so we additionally check the local part looks like a real name).

import { isGovernmentEmail, isValidEmailFormat, domainOf } from './identity'

const GRAVATAR = 'https://i.pravatar.cc/150?u='

function lookRealName(local) {
  const s = String(local || '').toLowerCase()
  if (s.length < 3) return false
  // Must not be pure digits / single repeated char / keyboard mash.
  if (/^\d+$/.test(s)) return false
  if (/^(.)\1+$/.test(s)) return false
  if (/^(qwerty|asdf|zxcv|abc|xyz|test|demo|apple|banana|email|mail|admin|user|info|lol|lolz|yo|hi|hey|put|anything|nothing|some|someone|none|na)$/.test(s)) return false
  // Two-letter-ish / placeholderish single words are suspicious.
  if (/^(a{1,3}|b{1,3}|c{1,3}|x{1,3}|y{1,3}|z{1,3})$/.test(s)) return false
  return true
}

// Returns { ok, reason, isGov, domain } — pure local logic (sync), no network.
export function localEmailCheck(email) {
  const value = String(email || '').trim()
  if (!value) return { ok: false, reason: 'Email is required.', isGov: false, domain: '' }
  if (!isValidEmailFormat(value)) {
    return { ok: false, reason: 'That doesn’t look like a valid email address.', isGov: false, domain: '' }
  }
  const domain = domainOf(value)
  const local = value.split('@')[0]
  if (!domain || domain.length < 4 || !domain.includes('.')) {
    return { ok: false, reason: 'The email domain looks invalid.', isGov: false, domain: '' }
  }
  const isGov = isGovernmentEmail(value)
  if (isGov && !lookRealName(local)) {
    return { ok: false, reason: 'This government address looks fake. Use a real name (e.g. firstname.lastname@gov.in).', isGov: true, domain }
  }
  return { ok: true, reason: '', isGov, domain }
}

// DNS-over-HTTPS MX/A lookup — returns true when the domain can receive mail.
// Cached per-process to avoid hammering the resolver.
const dnsCache = new Map()
export async function domainCanReceiveMail(domain) {
  const key = String(domain || '').toLowerCase()
  if (dnsCache.has(key)) return dnsCache.get(key)
  const check = async () => {
    try {
      const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null
      const timeout = ctrl ? setTimeout(() => ctrl.abort(), 4000) : null
      const mx = await fetch(`https://dns.google/resolve?name=${encodeURIComponent(key)}&type=MX`, {
        signal: ctrl ? ctrl.signal : undefined,
      }).then((r) => r.json())
      if (timeout) clearTimeout(timeout)
      if (Array.isArray(mx?.Answer) && mx.Answer.length > 0) return true
      const a = await fetch(`https://dns.google/resolve?name=${encodeURIComponent(key)}&type=A`, {
        signal: ctrl ? ctrl.signal : undefined,
      }).then((r) => r.json())
      return Array.isArray(a?.Answer) && a.Answer.length > 0
    } catch {
      // Network errors must not lock out real users — fail-open.
      return true
    }
  }
  const result = await check()
  dnsCache.set(key, result)
  return result
}

// Full async check used by authorize / the check-email endpoint.
export async function validateEmailForAuth(email) {
  const local = localEmailCheck(email)
  if (!local.ok) return local
  const reachable = await domainCanReceiveMail(local.domain)
  if (!reachable) {
    return { ...local, ok: false, reason: `The domain “${local.domain}” does not look like a real mailbox domain.` }
  }
  return { ...local, ok: true }
}

// Deterministic avatar fallback for locally-created accounts.
export function defaultAvatar(email) {
  return `${GRAVATAR}${encodeURIComponent(String(email || ''))}`
}