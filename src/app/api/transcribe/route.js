import { NextResponse } from 'next/server'

export const runtime = 'nodejs'
export const maxDuration = 60

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

// Whisper via Groq: same key the assistant already uses, fast and accurate on
// Indian languages. Hugging Face is the backup, and it must use the router
// host — api-inference.huggingface.co was retired and no longer resolves.
const HF_MODELS = [
  process.env.HF_MODEL,
  'openai/whisper-large-v3',
  'openai/whisper-large-v3-turbo',
].filter(Boolean)

// "hi-IN" -> "hi". Groq takes an ISO-639-1 hint, which stops short clips from
// being misdetected as an unrelated language.
//
// The hint is only sent when Whisper actually knows the code: Groq answers 400
// for anything else (Odia `or` and Kashmiri `ks` are the two our app uses), and
// a rejected hint fails the entire transcription. Omitting it lets Whisper
// auto-detect instead.
const WHISPER_LANGS = new Set(
  'af am ar as az ba be bg bn bo br bs ca cs cy da de el en es et eu fa fi fo fr gl gu ha haw he hi hr hu hy id is it ja jw ka kk km kn ko la lb ln lo lt lv mg mi mk ml mn mr ms mt my ne nl nn no oc pa pl ps pt ro ru sa sd si sk sl sn so sq sr su sv sw ta te tg th tk tl tr tt uk ur uz vi yi yo zh'.split(
    ' '
  )
)

function languageHint(raw) {
  const code = String(raw || '').trim().toLowerCase().split(/[-_]/)[0]
  return WHISPER_LANGS.has(code) ? code : ''
}

async function viaGroq(key, audio, lang) {
  const base = (process.env.LLM_BASE_URL || 'https://api.groq.com/openai/v1').replace(/\/$/, '')
  const form = new FormData()
  form.append('file', new Blob([audio], { type: 'audio/wav' }), 'speech.wav')
  form.append('model', process.env.GROQ_WHISPER_MODEL || 'whisper-large-v3-turbo')
  form.append('response_format', 'json')
  form.append('temperature', '0')
  if (lang) form.append('language', lang)

  const resp = await fetch(`${base}/audio/transcriptions`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}` },
    body: form,
  })
  if (!resp.ok) {
    const detail = await resp.text().catch(() => '')
    const err = new Error(`groq failed (${resp.status})`)
    err.status = resp.status
    err.detail = detail.slice(0, 200)
    throw err
  }
  const data = await resp.json().catch(() => null)
  return typeof data?.text === 'string' ? data.text.trim() : ''
}

async function viaHuggingFace(token, audio, model, attempt = 0) {
  const resp = await fetch(`https://router.huggingface.co/hf-inference/models/${model}`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'audio/wav',
      Accept: 'application/json',
    },
    body: audio,
  })

  // 503 with x-wait-for-model means the model is spinning up. One short grace
  // period is enough; beyond that we move to the next model.
  if (resp.status === 503 && resp.headers.get('x-wait-for-model') && attempt < 1) {
    await sleep(2500)
    return viaHuggingFace(token, audio, model, attempt + 1)
  }

  if (!resp.ok) {
    const detail = await resp.text().catch(() => '')
    const err = new Error(`${model} failed (${resp.status})`)
    err.status = resp.status
    err.detail = detail.slice(0, 200)
    throw err
  }

  const data = await resp.json().catch(() => null)
  return typeof data?.text === 'string' ? data.text.trim() : ''
}

export async function POST(req) {
  const groqKey = process.env.LLM_API_KEY
  const hfKey = process.env.HF_API_TOKEN || process.env.HF_TOKEN
  if (!groqKey && !hfKey) {
    return NextResponse.json(
      { error: 'Speech service not configured. Set LLM_API_KEY or HF_API_TOKEN.' },
      { status: 503 }
    )
  }

  let audio
  try {
    audio = await req.arrayBuffer()
  } catch {
    return NextResponse.json({ error: 'Could not read audio.' }, { status: 400 })
  }
  if (!audio || audio.byteLength === 0) {
    return NextResponse.json({ error: 'No audio received.' }, { status: 400 })
  }

  const lang = languageHint(req.headers.get('x-speech-lang'))
  const failures = []

  if (groqKey) {
    try {
      const text = await viaGroq(groqKey, audio, lang)
      if (text) return NextResponse.json({ text, engine: 'groq' })
      failures.push('groq returned no text')
    } catch (err) {
      failures.push(err?.detail ? `${err.message}: ${err.detail}` : String(err?.message || err))
    }
  }

  if (hfKey) {
    for (const model of HF_MODELS) {
      try {
        const text = await viaHuggingFace(hfKey, audio, model)
        if (text) return NextResponse.json({ text, engine: 'huggingface', model })
        failures.push(`${model} returned no text`)
      } catch (err) {
        failures.push(err?.detail ? `${err.message}: ${err.detail}` : String(err?.message || err))
        // A bad token fails identically for every model, so stop early.
        if (err?.status === 401 || err?.status === 403) break
      }
    }
  }

  return NextResponse.json(
    { error: 'Transcription request failed.', detail: failures.join(' | ').slice(0, 500) },
    { status: 502 }
  )
}
