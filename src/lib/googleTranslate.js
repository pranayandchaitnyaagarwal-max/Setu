// Free Google Translate bridge (no API key required).
//
// Google exposes its public web-translate endpoint at translate.googleapis.com.
// It is not part of the paid Cloud Translation API, so it has no billing setup
// and no key — which makes it the lowest-friction way to translate UI copy.
// Coverage is narrower than the Cloud API (dialects such as Garhwali or Tulu
// are not available), so callers should always keep an LLM fallback.

const ENDPOINT = 'https://translate.googleapis.com/translate_a/single'

// Language codes this endpoint reliably accepts. Everything else must go
// through the LLM route.
export const GOOGLE_LANGS = new Set([
  // 22 scheduled languages + English
  'en', 'hi', 'bn', 'ta', 'te', 'mr', 'gu', 'kn', 'ml', 'pa', 'or', 'as',
  'ur', 'ne', 'sd', 'ks', 'sa', 'sat', 'brx', 'doi', 'kok', 'mai', 'mni',
  // additional Indian languages the endpoint understands
  'bho', 'awa', 'mwr', 'lus', 'kha', 'tcy',
])

export function isGoogleLang(code) {
  return GOOGLE_LANGS.has(String(code || '').trim())
}

export async function googleTranslate(text, tgt, { source = 'en', timeout = 8000 } = {}) {
  const q = String(text || '').trim()
  if (!q || !tgt || !isGoogleLang(tgt)) return null
  if (source === tgt) return q

  // Small warm-instance cache: the same labels repeat across visitors and pages.
  const cache = (globalThis.__gtCache || (globalThis.__gtCache = new Map()))
  const cacheKey = `${source}|${tgt}|${q}`
  if (cache.has(cacheKey)) return cache.get(cacheKey)

  const body =
    `client=gtx&dt=t&sl=${encodeURIComponent(source)}` +
    `&tl=${encodeURIComponent(tgt)}&q=${encodeURIComponent(q)}`

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeout)
  try {
    // POST keeps long paragraphs (guides, policy pages) under URL length limits.
    const res = await fetch(ENDPOINT, {
      method: 'POST',
      signal: controller.signal,
      cache: 'no-store',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
      body,
    })
    if (!res.ok) return null
    const data = await res.json()
    const out = Array.isArray(data?.[0])
      ? data[0].map((part) => (Array.isArray(part) ? part[0] : '')).join('')
      : ''
    const value = out.trim() || null
    if (value) {
      if (cache.size > 600) cache.clear()
      cache.set(cacheKey, value)
    }
    return value
  } catch {
    return null
  } finally {
    clearTimeout(timer)
  }
}

export async function googleTranslateMany(texts, tgt, { source = 'en', concurrency = 6 } = {}) {
  if (!Array.isArray(texts) || !texts.length) return []
  if (!isGoogleLang(tgt) || tgt === 'en') return texts.slice()

  const out = new Array(texts.length).fill(null)
  let cursor = 0

  async function worker() {
    while (cursor < texts.length) {
      const index = cursor++
      out[index] = await googleTranslate(texts[index], tgt, { source })
    }
  }

  await Promise.all(
    Array.from({ length: Math.min(concurrency, texts.length) }, () => worker())
  )

  return out
}

export async function googleToEnglish(text) {
  return googleTranslate(text, 'en', { source: 'auto' })
}

// Last-resort free fallback when the Google bridge is rate-limited and no LLM
// key is configured. MyMemory allows ~500 bytes per query and needs no key.
export async function myMemoryTranslate(text, tgt, { source = 'en', timeout = 8000 } = {}) {
  const q = String(text || '').trim()
  if (!q || q.length > 450 || !tgt || tgt === 'en' || tgt === source) return null
  const url =
    'https://api.mymemory.translated.net/get?q=' +
    encodeURIComponent(q) +
    '&langpair=' +
    encodeURIComponent(`${source}|${tgt}`)
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeout)
  try {
    const res = await fetch(url, { signal: controller.signal, cache: 'no-store' })
    if (!res.ok) return null
    const data = await res.json()
    const out = String(data?.responseData?.translatedText || '').trim()
    if (!out || /INVALID (TARGET|SOURCE) LANGUAGE|MYMEMORY WARNING/i.test(out)) return null
    for (const p of q.matchAll(/\{[\w]+\}/g)) if (!out.includes(p[0])) return null
    return out
  } catch {
    return null
  } finally {
    clearTimeout(timer)
  }
}

export async function myMemoryTranslateMany(texts, tgt, { source = 'en', concurrency = 4 } = {}) {
  if (!Array.isArray(texts) || !texts.length) return []
  const out = new Array(texts.length).fill(null)
  let cursor = 0
  async function worker() {
    while (cursor < texts.length) {
      const i = cursor++
      out[i] = await myMemoryTranslate(texts[i], tgt, { source })
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, texts.length) }, () => worker()))
  return out
}
