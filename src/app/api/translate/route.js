import { NextResponse } from 'next/server'
import { enforceRateLimit } from '@/lib/rateLimit'
import { isGoogleLang, googleTranslateMany, googleToEnglish, myMemoryTranslateMany } from '@/lib/googleTranslate'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const maxDuration = 40

// Languages where passing a bare ISO code to the LLM gives poor results.
const TARGET_NAMES = {
  grt: 'Garo (A·chik) language of Meghalaya, India — write in Latin script, not English and not Khasi. Examples: "Features" = "Bisi dakgipa", "Sign in" = "Bako pangchak", "Password" = "Kuram", "Problem" = "Jajong", "Solution" = "Fixing", "Support" = "Dakchakanirang"',
  hne: 'Chhattisgarhi (छत्तीसगढ़ी)',
  bgc: 'Haryanvi (हरियाणवी)',
  brx: 'Bodo (बड़ो)',
  ks: 'Kashmiri (کٲشُر)',
  mni: 'Meitei (Manipuri)',
  lus: 'Mizo (Mizo ṭawng) — write in Latin script',
  kha: 'Khasi — write in Latin script',
  mwr: 'Marwari (मारवाड़ी)',
  awa: 'Awadhi (अवधी)',
  bho: 'Bhojpuri (भोजपुरी)',
}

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
    const headers = { 'Cache-Control': 'no-store' }
    if (!texts.length) return NextResponse.json({ translations: [] }, { headers })
    if (!tgt || tgt === 'en') {
      return NextResponse.json({ translations: texts }, { headers })
    }

    const valid = (src, value) => {
      if (typeof value !== 'string' || !value.trim()) return false
      for (const p of String(src).matchAll(/\{[\w]+\}/g)) {
        if (!value.includes(p[0])) return false
      }
      return true
    }

    // 1. Prefer the free Google bridge: no key, no monthly quota, low latency.
    let partial = null
    if (isGoogleLang(tgt)) {
      const g = await googleTranslateMany(texts, tgt)
      if (texts.every((src, i) => valid(src, g[i]))) {
        return NextResponse.json({ translations: g, provider: 'google' }, { headers })
      }
      partial = g
    }

    // 2. LLM fallback for languages Google does not cover (or when it is rate-limited).
    const out = texts.map((t, i) => {
      const p = partial && partial[i]
      return valid(t, p) ? p : t
    })
    const missingIdx = []
    texts.forEach((t, i) => {
      if (out[i] === t) missingIdx.push(i)
    })
    let usedLlm = false
    if (apiKey && missingIdx.length) {
      // Warm-instance cache: pages repeat the same labels across visitors, and
      // low-resource languages have tight token-per-minute limits at the LLM.
      const llmCache = (globalThis.__llmCache || (globalThis.__llmCache = new Map()))
      const payload = {}
      missingIdx.forEach((idx, j) => {
        const hit = llmCache.get(`${tgt}|${texts[idx]}`)
        if (hit) {
          out[idx] = hit
          usedLlm = true
        } else {
          payload[j] = texts[idx]
        }
      })
      const todo = Object.keys(payload)
      const base = (process.env.LLM_BASE_URL || 'https://api.groq.com/openai/v1').replace(/\/$/, '')
      const model = process.env.LLM_MODEL || 'openai/gpt-oss-20b'
      const langName = TARGET_NAMES[tgt] || `the language with code "${tgt}"`
      const totalChars = todo.reduce((n, k) => n + String(payload[k]).length, 0)
      // gpt-oss models spend tokens on hidden reasoning before the JSON answer;
      // leave enough room for both, and ask for light reasoning to keep it fast.
      const isGptOss = /gpt-oss/i.test(model)
      const maxTokens = Math.min(2000, Math.max(800, Math.ceil(totalChars * 2) + 300))
      for (let attempt = 1; todo.length && attempt <= 3; attempt++) {
        const controller = new AbortController()
        const timer = setTimeout(() => controller.abort(), 20000)
        try {
          const res = await fetch(`${base}/chat/completions`, {
            method: 'POST',
            signal: controller.signal,
            headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
            body: JSON.stringify({
              model,
              temperature: 0.2,
              max_tokens: maxTokens,
              ...(isGptOss ? { reasoning_effort: 'low' } : {}),
              messages: [
                { role: 'system', content: `You are a translator for the Sabka Adhikar citizen platform. Translate each value into ${langName}. Respond ONLY with a JSON object mapping each numeric key to its translation. Keep placeholders like {n} unchanged, and keep brand names unchanged: Sabka Adhikar, Sahayak, Aadhaar, UIDAI, PM-KISAN, MGNREGA, Ayushman Bharat, PM Awas Yojana, CPGRAMS, PFMS, OTP, e-KYC, Google, Dashboard, Peer Connect.` },
                { role: 'user', content: JSON.stringify(payload) },
              ],
            }),
          })
          if (res.ok) {
            const data = await res.json()
            const content = String(data?.choices?.[0]?.message?.content || data?.choices?.[0]?.message?.reasoning_content || '').trim()
            const parsed = extractJson(content)
            if (parsed) {
              todo.forEach((j) => {
                const idx = missingIdx[Number(j)]
                const value = parsed[j]
                if (typeof value === 'string' && valid(texts[idx], value)) {
                  out[idx] = value.trim()
                  if (llmCache.size > 1500) llmCache.clear()
                  llmCache.set(`${tgt}|${texts[idx]}`, value.trim())
                  usedLlm = true
                }
              })
            }
            break
          }
          // Groq's free tier reports how long until the token window resets.
          const detail = await res.text().catch(() => '')
          const wait = detail.match(/try again in ([\d.]+)s/i)
          if (res.status === 429 && wait && attempt < 3) {
            const ms = Math.min(9000, Math.ceil(parseFloat(wait[1]) * 1000) + 300)
            await new Promise((r) => setTimeout(r, ms))
            continue
          }
          break
        } catch { break }
        finally { clearTimeout(timer) }
      }
    }

    // 3. Free MyMemory fallback for anything the first two sources missed.
    let usedMyMemory = false
    const still = texts.map((t, i) => (out[i] === t ? i : -1)).filter((i) => i >= 0)
    if (still.length) {
      const mm = await myMemoryTranslateMany(still.map((i) => texts[i]), tgt)
      still.forEach((idx, j) => {
        if (valid(texts[idx], mm[j]) && mm[j] !== texts[idx]) {
          out[idx] = mm[j]
          usedMyMemory = true
        }
      })
    }

    const provider = usedLlm ? 'groq' : usedMyMemory ? 'mymemory' : partial ? 'google' : 'none'
    return NextResponse.json({ translations: out, provider }, { headers })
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
