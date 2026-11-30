// Lightweight in-memory per-IP rate limiter for write-heavy API routes.
// Verdicts are keyed by a bucket name + client IP so different endpoints have
// independent budgets. Bounded memory: expired buckets are pruned lazily and
// the store is capped to guard against peaks.

const WINDOW_MS = 60 * 1000
const MAX_BUCKETS = 10000

const buckets = new Map()

function clientIp(req) {
  const fwd = req.headers.get('x-forwarded-for') || ''
  const ip = String(fwd).split(',')[0].trim()
  return ip || req.headers.get('x-real-ip') || 'unknown'
}

export function rateLimit(req, { key = 'default', limit = 30, windowMs = WINDOW_MS } = {}) {
  const ip = clientIp(req)
  const now = Date.now()
  const id = `${key}::${ip}`
  let b = buckets.get(id)
  if (!b || b.resetAt <= now) {
    b = { count: 0, resetAt: now + windowMs }
    buckets.set(id, b)
  }
  b.count += 1
  if (buckets.size > MAX_BUCKETS) {
    for (const [k, v] of buckets) {
      if (v.resetAt <= now) buckets.delete(k)
      if (buckets.size <= MAX_BUCKETS) break
    }
  }
  if (b.count > limit) {
    const retryAfterMs = Math.max(0, b.resetAt - now)
    return { limited: true, retryAfterMs }
  }
  return { limited: false, remaining: limit - b.count }
}

// Convenience wrapper that emits a 429 JSON response when limited.
export function enforceRateLimit(req, opts) {
  const r = rateLimit(req, opts)
  if (r.limited) {
    return new Response(JSON.stringify({ error: 'Too many requests. Please slow down.', retryAfterMs: r.retryAfterMs }), {
      status: 429,
      headers: { 'Content-Type': 'application/json', 'Retry-After': String(Math.ceil(r.retryAfterMs / 1000)) },
    })
  }
  return null
}