import { NextResponse } from 'next/server'
import { isAdminKey } from '@/lib/adminAccess'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const maxDuration = 60

const SYS =
  'You are a professional contributor to the UI of "Sabka Adhikar" (सबका अधिकार), a citizen welfare platform in India. Translate each English UI string into {TARGET} — clear, natural, colloquial but respectful language a citizen would use. Rules:\n' +
  '1. Respond ONLY with a JSON object mapping each input key to its translation. No prose, no code fences.\n' +
  '2. Keep every placeholder like {n}, {name}, {ref}, {action}, {email}, {code} exactly as written, inside the translation.\n' +
  '3. Keep brand / scheme / proper nouns unchanged: Sabka Adhikar, Sahayak, Aadhaar, UIDAI, PM-KISAN, MGNREGA, Ayushman Bharat, PM Awas Yojana, CPGRAMS, PFMS, NFC, OTP, e-KYC, ID, AI, Dashboard, Peer Connect, Google, WELF-XXXX codes, and English words a citizen knows (OTP, ID, QR, PDF, JPG).\n' +
  '4. For {TARGET} that uses a non-Latin script, fully transliterate the majority of the text into that script; keep numeric figures and codes in Latin digits.\n' +
  '5. If the input is already a placeholder example (starts with "e.g."/ "जैसे" / "উদা."), translate the label part but keep the example value untranslated.\n' +
  '6. Never translate "Sabka adhikar, ek hi setu".'

function extractJson(text) {
  const t = text.trim()
  try {
    return JSON.parse(t)
  } catch {}
  const fenced = t.match(/```(?:json)?\s*([\s\S]*?)```/i)
  if (fenced) {
    try {
      return JSON.parse(fenced[1].trim())
    } catch {}
  }
  // Brace-aware scan: track depth, ignoring braces inside quoted strings.
  for (let s = t.indexOf('{'); s !== -1; s = t.indexOf('{', s + 1)) {
    let depth = 0
    let inStr = false
    let esc = false
    for (let i = s; i < t.length; i++) {
      const c = t[i]
      if (inStr) {
        if (esc) esc = false
        else if (c === '\\') esc = true
        else if (c === '"') inStr = false
        continue
      }
      if (c === '"') inStr = true
      else if (c === '{') depth++
      else if (c === '}') {
        depth--
        if (depth === 0) {
          try {
            return JSON.parse(t.slice(s, i + 1))
          } catch {}
          break
        }
      }
    }
  }
  return null
}

export async function POST(req) {
  if (!isAdminKey(req.headers.get('x-admin-key'))) {
    return NextResponse.json({ error: 'Forbidden.' }, { status: 403 })
  }
  let body = {}
  try { body = await req.json() } catch {}
  const target = String(body?.target || '').trim()
  const items = Array.isArray(body?.items) ? body.items : []
  if (!target || !items.length) {
    return NextResponse.json({ error: 'Missing target or items.' }, { status: 400 })
  }

  const payload = {}
  for (const it of items) {
    if (it && it.k != null && typeof it.v === 'string' && it.v !== '') {
      payload[String(it.k)] = it.v
    }
  }
  const keys = Object.keys(payload)
  if (!keys.length) return NextResponse.json({ translations: {} })

  const system = SYS.replaceAll('{TARGET}', target)
  const userPrompt =
    'Translate each value below into ' + target + '. Keep the keys unchanged.\n' +
    JSON.stringify(payload)

  const provider = String(body?.provider || 'groq')
  const candidates =
    provider === 'hf'
      ? [
          { base: 'https://router.huggingface.co/v1', key: process.env.HF_API_TOKEN || process.env.HF_TOKEN, model: String(body?.model || process.env.SAHAYAK_HF_MODEL || 'meta-llama/Meta-Llama-3.1-8B-Instruct'), label: 'hf' },
        ]
      : [
          { base: (process.env.LLM_BASE_URL || 'https://api.groq.com/openai/v1').replace(/\/$/, ''), key: process.env.LLM_API_KEY, model: String(body?.model || process.env.LLM_MODEL || 'openai/gpt-oss-20b'), label: 'groq' },
        ]

  let lastErr = null
  for (const c of candidates) {
    if (!c.key) { lastErr = `no key for ${c.label}`; continue }
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 55000)
    try {
      const res = await fetch(`${c.base}/chat/completions`, {
        method: 'POST',
        signal: controller.signal,
        headers: { Authorization: `Bearer ${c.key}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: c.model,
          temperature: 0.2,
          max_tokens: 6000,
          messages: [
            { role: 'system', content: system },
            { role: 'user', content: userPrompt },
          ],
        }),
      })
      if (!res.ok) {
        const detail = (await res.text()).slice(0, 300)
        lastErr = `${c.label} ${res.status}: ${detail}`
        if (res.status === 429) return NextResponse.json({ error: 'rate-limited', detail, provider: c.label }, { status: 429 })
        continue
      }
      const data = await res.json()
      const choice = data?.choices?.[0]?.message
      const content = String(choice?.content || choice?.reasoning_content || '').trim()
      if (!content) {
        lastErr = `Empty LLM response (${c.label}).`
        continue
      }
      const parsed = extractJson(content)
      if (!parsed) {
        lastErr = `Could not parse LLM JSON (${c.label}).`
        continue
      }
      const out = {}
      for (const k of keys) {
        const v = parsed[k]
        if (typeof v === 'string' && v.trim() !== '') out[k] = v.trim()
        else if (typeof v === 'object' && v && typeof v.text === 'string') out[k] = v.text.trim()
      }
      for (const k of keys) {
        if (out[k] != null) {
          const orig = String(payload[k])
          for (const m of orig.matchAll(/\{[\w]+\}/g)) {
            if (!out[k].includes(m[0])) { delete out[k]; break }
          }
        }
      }
      return NextResponse.json({ translations: out, provider: c.label }, { headers: { 'Cache-Control': 'no-store' } })
    } catch (e) {
      lastErr = `${c.label} ${String(e && e.message ? e.message : e).slice(0, 200)}`
    } finally {
      clearTimeout(timer)
    }
  }
  return NextResponse.json({ error: `All providers failed: ${lastErr}` }, { status: 502 })
}