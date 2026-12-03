// Identity / official-email validation helpers.
//
// The admin (official) registration collects a government email. We treat a
// "real" official ID as one whose domain is a recognized Indian government
// domain. Anything else (including malformed/look-alike addresses such as
// "demo@gov.i") is flagged as an exception.

// Recognized Indian government domains (suffix match).
const GOV_DOMAINS = ['gov.in', 'nic.in']

// A few well-known public suffixes we never treat as "official".
const NON_GOV_TLDS = ['com', 'in', 'org', 'net', 'edu', 'co']

export function isValidEmailFormat(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim())
}

export function isGovernmentEmail(email) {
  if (!isValidEmailFormat(email)) return false
  const domain = String(email).trim().toLowerCase().split('@')[1] || ''
  return GOV_DOMAINS.some((d) => domain === d || domain.endsWith('.' + d))
}

export function domainOf(email) {
  return String(email || '').trim().toLowerCase().split('@')[1] || ''
}

// Returns a structured verdict used to drive the UI indicator.
//   level: 'ok' | 'warn' | 'error'
//   isReal: boolean  -> a genuine government official ID
export function analyzeOfficialEmail(email) {
  const value = String(email || '').trim()
  if (!value) {
    return { format: false, isGov: false, isReal: false, level: 'warn', message: 'Enter your official government email.' }
  }
  if (!isValidEmailFormat(value)) {
    return { format: false, isGov: false, isReal: false, level: 'error', message: 'That doesn’t look like a valid email address.' }
  }
  if (isGovernmentEmail(value)) {
    return { format: true, isGov: true, isReal: true, level: 'ok', message: 'Verified Government ID ✓' }
  }
  // Format is valid but it isn't a recognized government domain -> exception.
  return {
    format: true,
    isGov: false,
    isReal: false,
    level: 'error',
    message: 'This is not a government email. Use an official address ending in .gov.in (e.g. name@gov.in).',
  }
}

// Role-based local-part prefixes used by Indian departments. These are a
// signal, never proof: they only raise confidence so a moderator can
// fast-track a posting that also checks out against the department directory.
const ROLE_PATTERNS = [
  { re: /^(collector|dc|dm)[._-]/, role: 'District Collector / DM' },
  { re: /^(cmo|cmoh|cdmo)[._-]/, role: 'Chief Medical Officer' },
  { re: /^(registrar|ar|dr)[._-]/, role: 'Registrar' },
  { re: /^(bdo|bdpo)[._-]/, role: 'Block Development Officer' },
  { re: /^(ddo|dto|dy[._-]?collector)/, role: 'District-level officer' },
  { re: /^(secy|secretary|ps|osd)[._-]/, role: 'Department secretariat' },
  { re: /^(nodal|sno)[._-]/, role: 'Nodal officer' },
]

export function matchRolePattern(email) {
  const local = String(email || '').trim().toLowerCase().split('@')[0] || ''
  for (const rule of ROLE_PATTERNS) {
    if (rule.re.test(local)) return { matched: true, role: rule.role }
  }
  return { matched: false, role: null }
}

// Step 2 of the official-onboarding flow: a structured confidence verdict.
//   confidence: 'high' | 'standard' | 'none'
// 'high' means the address is on a government domain AND its local part looks
// like a department role account, so it can be fast-tracked for moderator
// approval. It never means "verified": a moderator still confirms the posting
// against the department's official directory before the account is activated.
export function assessOfficialEmail(email) {
  const verdict = analyzeOfficialEmail(email)
  if (!verdict.isGov) {
    return { ...verdict, confidence: 'none', rolePattern: null }
  }
  const role = matchRolePattern(email)
  return {
    ...verdict,
    confidence: role.matched ? 'high' : 'standard',
    rolePattern: role.role,
    message: role.matched
      ? `Government ID recognised (${role.role} pattern). Fast-track review.`
      : 'Verified Government ID. Standard review required.',
  }
}

// Officials transfer frequently, so every confirmed posting expires. The
// account falls back to pending review once the re-verification date passes.
export const REVERIFY_MONTHS = 6

export function nextReverificationDate(from = new Date()) {
  const d = new Date(from)
  d.setMonth(d.getMonth() + REVERIFY_MONTHS)
  return d
}

export function isReverificationDue(verifiedAt) {
  if (!verifiedAt) return false
  const due = nextReverificationDate(new Date(verifiedAt))
  return due.getTime() <= Date.now()
}
