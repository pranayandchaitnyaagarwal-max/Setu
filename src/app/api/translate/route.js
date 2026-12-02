import { NextResponse } from 'next/server'
import { enforceRateLimit } from '@/lib/rateLimit'
import { isGoogleLang, googleTranslateMany, googleToEnglish } from '@/lib/googleTranslate'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const maxDuration = 15

const TO_ENGLISH_PROMPT =
  'Translate the user message into clear, natural English. Preserve numbers, codes and proper nouns. Output only the translation — nothing else.'

function extractJson(text) {
  const t = text.trim()
  try { return JSON.parse(t) } catch {}
  const fenced = t.match(/```(?:json)?\s*([\s\S]*?)```/i)
  if (fenced) { try { return JSON.parse(fenced[1].trim()) } catch {} }
  for (let s = t.indexOf('{'); s !== -1; s = t.indexOf('{', s + 1)) {
    let depth = 0, inStr = false, esc = false
    for (let i = s; i < t.length; i++) {
      const c = t[i]
      if (inStr) { if (esc) esc = false; else if (c === '\\') esc = true; else if (c === '"') inStr = false; continue }
      if (c === '"') inStr = true
      else if (c === '{') depth++
      else if (c === '}') { depth--; if (depth === 0) { try { return JSON.parse(t.slice(s, i + 1)) } catch {} ; break } }
    }
  }
  return null
}

export async function POST(req) {
  const limited = enforceRateLimit(req, { key: 'translate', limit: 40, windowMs: 60_000 })
  if (limited) return limited

  let body = {}
  try { body = await req.json() } catch { }

  const apiKey = process.env.LLM_API_KEY

  // Shape A: client runtime translation  { texts: string[], tgt: langCode }
  if (Array.isArray(body?.texts)) {
    const texts = body.texts.map((t) => String(t || '').trim()).filter(Boolean)
    const tgt = String(body?.tgt || '').trim()
    if (!texts.length) return NextResponse.json({ translations: [] }, { headers: { 'Cache-Control': 'no-store' } })
    if (!tgt || tgt === 'en') {
      return NextResponse.json({ translations: texts }, { headers: { 'Cache-Control': 'no-store' } })
    }

    // Prefer the free Google bridge: no key, no monthly quota, and much lower
    // latency than an LLM round-trip. Fall back to the LLM for languages the
    // endpoint does not cover (most of India's smaller dialects).
    if (isGoogleLang(tgt)) {
      const g = await googleTranslateMany(texts, tgt)
      const ok = texts.every((src, i) => {
        const v = g[i]
        if (typeof v !== 'string' || !v.trim()) return false
        for (const p of String(src).matchAll(/\{[\w]+\}/g)) {
          if (!v.includes(p[0])) return false
        }
        return true
      })
      if (ok) {
        return NextResponse.json(
          { translations: g, provider: 'google' },
          { headers: { 'Cache-Control': 'no-store' } }
        )
      }
    }

    const apiKey = process.env.LLM_API_KEY
    if (!apiKey) {
      return NextResponse.json({ translations: texts }, { headers: { 'Cache-Control': 'no-store' } })
    }
    const payload = {}
    texts.forEach((t, i) => { payload[i] = t })
    const base = (process.env.LLM_BASE_URL || 'https://api.groq.com/openai/v1').replace(/\/$/, '')
    const model = process.env.LLM_MODEL || 'openai/gpt-oss-20b'
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 11000)
    try {
      const res = await fetch(`${base}/chat/completions`, {
        method: 'POST',
        signal: controller.signal,
        headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model,
          temperature: 0.2,
          max_tokens: 1200,
          messages: [
            { role: 'system', content: `You are a translator. Translate each value into the language with code "${tgt}". Respond ONLY with a JSON object mapping each numeric key to its translation. Keep placeholders like {n} unchanged.` },
            { role: 'user', content: JSON.stringify(payload) },
          ],
        }),
      })
      if (res.ok) {
        const data = await res.json()
        const content = String(data?.choices?.[0]?.message?.content || data?.choices?.[0]?.message?.reasoning_content || '').trim()
        const parsed = extractJson(content)
        if (parsed) {
          const out = texts.map((t, i) => (typeof parsed[i] === 'string' && parsed[i].trim() ? parsed[i].trim() : t))
          return NextResponse.json({ translations: out }, { headers: { 'Cache-Control': 'no-store' } })
        }
      }
    } catch { /* fall through */ }
    finally { clearTimeout(timer) }
    return NextResponse.json({ translations: texts }, { headers: { 'Cache-Control': 'no-store' } })
  }

  // Shape B: single text -> English
  const text = String(body?.text || '').trim()
  if (!text) return NextResponse.json({ error: 'Missing text.' }, { status: 400 })

  if (!apiKey) return NextResponse.json({ text: text.slice(0, 2000) }, { headers: { 'Cache-Control': 'no-store' } })

  const base = (process.env.LLM_BASE_URL || 'https://api.groq.com/openai/v1').replace(/\/$/, '')
  const model = process.env.LLM_MODEL || 'openai/gpt-oss-20b'
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 11000)
  try {
    const res = await fetch(`${base}/chat/completions`, {
      method: 'POST',
      signal: controller.signal,
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model,
        temperature: 0.1,
        max_tokens: Math.min(900, Math.max(200, text.length + 160)),
        messages: [
          { role: 'system', content: TO_ENGLISH_PROMPT },
          { role: 'user', content: text.slice(0, 1600) },
        ],
      }),
    })
    if (res.ok) {
      const data = await res.json()
      const translated = String(data?.choices?.[0]?.message?.content || '').trim()
      if (translated) return NextResponse.json({ text: translated.slice(0, 2000) }, { headers: { 'Cache-Control': 'no-store' } })
    }
  } catch { /* fall through */ }
  finally { clearTimeout(timer) }
  return NextResponse.json({ text: text.slice(0, 2000) }, { headers: { 'Cache-Control': 'no-store' } })
}
