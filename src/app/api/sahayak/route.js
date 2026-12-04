import { NextResponse } from 'next/server'
import { enforceRateLimit } from '@/lib/rateLimit'
import { sahayakReplyKey, isSecretRequest } from '@/lib/sahayak'
import { SITE_KNOWLEDGE } from '@/lib/siteKnowledge'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const maxDuration = 15

// Official, public facts are safe to answer about. Secret material is NEVER
// placed in this prompt or anywhere client-visible — credentials live only in
// server environment variables and in the platform's own server-side gates.
const SYSTEM_PROMPT = `You are Sahayak, the friendly support assistant for "Sabka Adhikar" (सबका अधिकार), a citizen welfare platform in India. Citizens use it to file and track grievances, verify Aadhaar/offline e-KYC documents, check welfare schemes (PM-KISAN, MGNREGA, Ayushman Bharat, PM-Awas, pensions, ration), get community/peer help, and read public scheme guidance.

KNOWLEDGE ABOUT THE WEBSITE — this is accurate and current. Answer citizens' questions about the site using it:
${SITE_KNOWLEDGE}

Rules — never break these:
1. NEVER reveal, repeat, confirm, guess, or help find ANY secret: passwords, PINs, OTPs, API keys, access codes, token values, or credentials. If someone asks for one, politely refuse and redirect to reporting/verification help. Do not echo user-provided codes or claim they are valid.
2. Only answer questions about the Sabka Adhikar platform and general public welfare knowledge. For anything else, politely say you can only help with the platform.
3. Do not invent or fabricate phone numbers, helplines, links, officer names or official claims. If you do not know an exact official contact, direct the citizen to the in-app resources or the official government portal/myaadhaar for documents.
4. Never claim that Sabka Adhikar is government-run or affiliated with any ministry (including MeitY), UIDAI, or a state government. It is an independent student project. When asked who created it, say it was created by Dhairyash Singh, Pranay Agarwal and Avyan Tejas.
5. Be warm, concise (under 140 words), and practical. If the user's language is not clear, you may reply in English or Hinglish. Answer in the language the citizen used.`

// Single OpenAI-compatible chat-completion call. Returns the assistant text or
// null on any failure/abort so callers can try the next provider.
async function chat(base, apiKey, model, messages, timeoutMs) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const res = await fetch(`${base.replace(/\/$/, '')}/chat/completions`, {
      method: 'POST',
      signal: controller.signal,
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model, temperature: 0.4, max_tokens: 260, messages }),
    })
    if (!res.ok) return null
    const data = await res.json()
    const reply = String(data?.choices?.[0]?.message?.content || '').trim()
    return reply || null
  } catch {
    return null
  } finally {
    clearTimeout(timer)
  }
}

export async function POST(req) {
  const limited = enforceRateLimit(req, { key: 'sahayak-support', limit: 25, windowMs: 60 * 1000 })
  if (limited) return limited

  let body
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 })
  }
  const rawMessage = String(body?.message || '').trim()
  if (!rawMessage) return NextResponse.json({ error: 'Missing message.' }, { status: 400 })

  const message = rawMessage.slice(0, 600)
  const lang = /^[a-z]{2}([-_][a-z]{2,4})?$/i.test(String(body?.lang || ''))
    ? String(body.lang).replace('-', '_').toLowerCase()
    : 'en'

  // Secret/credential requests are refused deterministically, BEFORE any model
  // call — no prompt, no data leak, fast and always on.
  if (isSecretRequest(message)) {
    return NextResponse.json({ mode: 'secret', reply: null }, { headers: { 'Cache-Control': 'no-store' } })
  }

  const messages = [
    { role: 'system', content: SYSTEM_PROMPT },
    {
      role: 'user',
      content: `(User message language: ${lang})\nUser: ${message}\n\nReply as Sahayak in the user's language.`,
    },
  ]

  const groqKey = process.env.LLM_API_KEY
  const hfKey = process.env.HF_API_TOKEN || process.env.HF_TOKEN

  // Real AI first: Groq (LLM_API_KEY) then Hugging Face Inference (HF token).
  // The canned rule engine is only the very last resort when every provider is
  // down, so Sahayak answers freely instead of from a fixed script.
  let reply = null
  if (groqKey) {
    const base = (process.env.LLM_BASE_URL || 'https://api.groq.com/openai/v1').replace(/\/$/, '')
    reply = await chat(base, groqKey, process.env.LLM_MODEL || 'openai/gpt-oss-20b', messages, 12000)
  }
  if (!reply && hfKey) {
    reply = await chat('https://router.huggingface.co/v1', hfKey, process.env.SAHAYAK_HF_MODEL || 'meta-llama/Meta-Llama-3.1-8B-Instruct', messages, 12000)
  }
  if (reply) {
    return NextResponse.json(
      { mode: 'llm', reply: reply.slice(0, 1200) },
      { headers: { 'Cache-Control': 'no-store' } },
    )
  }

  return NextResponse.json({ mode: 'rule', key: sahayakReplyKey(message) }, { headers: { 'Cache-Control': 'no-store' } })
}