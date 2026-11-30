// Attachment security scanner (free, keyless).
//
// Real-time antivirus APIs need keys; instead we do robust offline checks that
// catch the overwhelming majority of malware distributed through chat:
//   - decode the data URL / base64 payload and inspect magic bytes
//   - reject executables (PE/MZ, ELF, Mach-O), scripts/interpreter shebangs,
//     Office macro formats, and anything that isn't a plausible image
//   - verify the declared MIME type matches the actual content
// When VIRUSTOTAL_API_KEY is set we also submit the file to VirusTotal and
// treat a malicious verdict as a kill regardless of the offline sniff.
import { NextResponse } from 'next/server'

const SAFE_IMAGE_SIGNATURES = [
  { sig: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], mimes: ['image/png'] },
  { sig: [0xff, 0xd8, 0xff], mimes: ['image/jpeg', 'image/jpg'] },
  { sig: [0x47, 0x49, 0x46, 0x38], mimes: ['image/gif'] },
  { sig: [0x52, 0x49, 0x46, 0x46], mimes: ['image/webp'] }, // RIFF....WEBP
]

const DANGEROUS_SIGNATURES = [
  { name: 'Windows executable', sig: [0x4d, 0x5a] },
  { name: 'ELF executable', sig: [0x7f, 0x45, 0x4c, 0x46] },
  { name: 'Mach-O binary', sig: [0xfe, 0xed, 0xfa, 0xce] },
  { name: 'Mach-O 64 binary', sig: [0xfe, 0xed, 0xfa, 0xcf] },
  { name: 'OLE/Compound document', sig: [0xd0, 0xcf, 0x11, 0xe0] }, // Office/RTF-ish
  { name: 'ZIP archive', sig: [0x50, 0x4b, 0x03, 0x04] },
  { name: '7-zip archive', sig: [0x37, 0x7a, 0xbc, 0xaf] },
  { name: 'RAR archive', sig: [0x52, 0x61, 0x72, 0x21] },
  { name: 'gzip archive', sig: [0x1f, 0x8b] },
  { name: 'tar archive (.tar)', sig: [0x75, 0x73, 0x74, 0x61, 0x72] },
]

const SUSPICIOUS_EXTENSIONS = /\.(exe|dll|scr|bat|cmd|com|pif|js|jse|vbs|vbe|wsh|wsf|hta|msi|msp|apk|jar|py|rb|sh|ps1|reg|lnk|docm|xlsm|pptm)$/i

function startsWith(buf, sig) {
  if (buf.length < sig.length) return false
  for (let i = 0; i < sig.length; i++) if (buf[i] !== sig[i]) return false
  return true
}

function hasShebang(buf) {
  return buf.length >= 2 && buf[0] === 0x23 && buf[1] === 0x21
}

// Extract { mime, name, bytes } from a stored attachment (data URL or raw file name).
export async function parseAttachment(raw) {
  const value = String(raw || '')
  if (!value) return null
  let mime = ''
  let name = ''
  let bytes = null
  if (value.startsWith('data:')) {
    const match = value.match(/^data:([^;,]*);base64,(.*)$/s)
    if (match) {
      mime = String(match[1] || '').toLowerCase()
      bytes = Buffer.from(match[2], 'base64')
    } else {
      return { error: 'Unsupported attachment encoding.' }
    }
  } else {
    // Non-image attachments are stored as { name, data:'' } JSON in the DB.
    try {
      const a = JSON.parse(value)
      if (a && typeof a === 'object') {
        name = String(a.name || '')
        if (a.type === 'file' && !a.data) return { name, fileOnly: true, bytes: null }
        if (a.data && a.data.startsWith('data:')) return parseAttachment(a.data)
        return { name: a.name || 'unnamed' }
      }
    } catch { }
    // Raw display-name only (community file types are stored as JSON).
    return { name: value.slice(0, 120) }
  }
  return { mime, name, bytes }
}

// Offline malware/undesirable scan. Returns { safe, verdict }.
export async function offlineScan(attachment) {
  const parsed = await parseAttachment(attachment)
  if (!parsed) return { safe: true }
  if (parsed.error) return { safe: false, verdict: parsed.error }
  const { error } = parsed
  if (error) return { safe: false, verdict: error }
  const name = parsed.name || ''

  // Check the file name first — applies to both data-URL images and the
  // name-only "file" attachments (which carry no payload we can scan).
  if (SUSPICIOUS_EXTENSIONS.test(name)) {
    return { safe: false, verdict: `Blocked file type (.${(name.match(/\.(\w+)$/) || [])[1] || 'exe'} is not allowed).` }
  }
  if (parsed.fileOnly) return { safe: true, fileOnly: true }

  if (!parsed.bytes || parsed.bytes.length === 0) {
    // A non-image "file" with a name but no payload is fine (name already
    // checked). An *image* with an empty decoded payload is broken garbage.
    if (parsed.mime && parsed.mime.startsWith('image/')) {
      return { safe: false, verdict: 'This image could not be read. Please upload a valid image.' }
    }
    return { safe: true }
  }

  const buf = parsed.bytes

  // Executables / archives / scripts → kill.
  for (const d of DANGEROUS_SIGNATURES) {
    if (startsWith(buf, d.sig)) {
      return { safe: false, verdict: `${d.name} blocked — this file looks suspicious and was not uploaded.` }
    }
  }
  if (hasShebang(buf)) {
    return { safe: false, verdict: 'Script files are not allowed.' }
  }

  // Verify it's actually an image of a known-safe type.
  const mime = parsed.mime || ''
  if (mime.startsWith('image/')) {
    const recognized = SAFE_IMAGE_SIGNATURES.find((s) => startsWith(buf, s.sig))
    if (!recognized) {
      return { safe: false, verdict: 'This image format is not recognised and could not be verified.' }
    }
    if (recognized.mimes.indexOf(mime) === -1) {
      return { safe: false, verdict: `File content (${recognized.mimes[0]}) does not match the declared type (${mime}).` }
    }
    return { safe: true, wasImage: true }
  }

  // Anything that is not an image is unsafe to render/stored as data URL.
  return { safe: false, verdict: 'Only images can be shared here.' }
}

// Optional VirusTotal scan (needs VIRUSTOTAL_API_KEY). Returns { vt, safe }.
async function virusTotalScan(attachment) {
  const key = process.env.VIRUSTOTAL_API_KEY
  if (!key) return { vt: false, safe: true }
  try {
    const parsed = await parseAttachment(attachment)
    if (!parsed || !parsed.bytes) return { vt: false, safe: true }
    const body = new FormData()
    body.append('file', new Blob([parsed.bytes], { type: parsed.mime || 'application/octet-stream' }), parsed.name || 'file')
    const up = await fetch('https://www.virustotal.com/api/v3/files', {
      method: 'POST',
      headers: { 'x-apikey': key },
      body,
    })
    const upData = await up.json()
    if (!up.ok) return { vt: false, safe: true }
    const analysisId = upData?.data?.id
    if (!analysisId) return { vt: false, safe: true }
    // Poll for the verdict (VT is async).
    let verdict = null
    for (let i = 0; i < 12; i++) {
      await new Promise((r) => setTimeout(r, 5000))
      const res = await fetch(`https://www.virustotal.com/api/v3/analyses/${analysisId}`, {
        headers: { 'x-apikey': key },
      })
      const data = await res.json()
      const stats = data?.data?.attributes?.stats
      if (stats) {
        verdict = stats
        break
      }
    }
    if (verdict && (verdict.malicious || 0) > 0) {
      return { vt: true, safe: false, verdict: `VirusTotal flagged this file (${verdict.malicious} engine(s) report malicious).` }
    }
    return { vt: true, safe: true }
  } catch {
    return { vt: false, safe: true }
  }
}

// Full scan pipeline used by upload routes.
export async function scanAttachment(attachment) {
  const offline = await offlineScan(attachment)
  if (!offline.safe) return { safe: false, verdict: offline.verdict, scanner: 'offline' }
  const vt = await virusTotalScan(attachment)
  if (!vt.safe) return { safe: false, verdict: vt.verdict, scanner: 'virustotal' }
  return { safe: true }
}

// ---------------------------------------------------------------------------
// Visual content moderation for images. The offline scan above verifies a file
// is really an image; this checks what the image *shows*: nudity / sexual or
// "romantic" content, and whether the picture is even related to the community
// topic it was posted in. It uses a vision-capable LLM over the same API key
// used for text moderation (no extra secrets needed) and deliberately FAILS
// OPEN: if no vision model is reachable the image is still malware-scanned, we
// just cannot judge its content, so we don't reject it.
// ---------------------------------------------------------------------------
const VISION_TIMEOUT_MS = 8_000 // per-attempt concern only; the shared deadline below rules
const VISION_DEADLINE_MS = 25_000 // total across candidates (routes maxDuration is 60)
const MAX_VISION_BYTES = 8 * 1024 * 1024 // vision needs a base64 data URL in-memory

function resolveVision() {
  // Prefer the Hugging Face router: HF_API_TOKEN is set on this deployment and
  // the router serves current open vision models. Falls back to whatever
  // LLM_API_KEY/LLM_BASE_URL points at.
  const hf = process.env.HF_API_TOKEN || process.env.HF_TOKEN
  const override = (process.env.VISION_MODEL || '').trim()
  const hfCandidates = override
    ? [override]
    : ['Qwen/Qwen3-VL-30B-A3B-Instruct', 'openai/gpt-oss-120b', 'deepseek-ai/DeepSeek-V4-Flash-Vision-Exp', 'openai/gpt-oss-20b']
  if (hf) {
    return { key: hf, base: 'https://router.huggingface.co/v1', candidates: hfCandidates }
  }
  const key = process.env.LLM_API_KEY
  const base = process.env.LLM_BASE_URL || 'https://api.groq.com/openai/v1'
  let candidates = []
  if (override) candidates = [override]
  else if (base.includes('huggingface')) candidates = hfCandidates
  else candidates = ['llama-3.2-11b-vision-instruct', 'llama-3.2-90b-vision-preview', 'gemma-3-27b-it', 'qwen-2.5-vl-32b']
  return { key, base, candidates }
}

// `topic` is the display name of the community so the model can judge whether
// the picture actually belongs there (a random "romantic" selfie in a sewage
// complaint chat should be blocked as both inappropriate AND unrelated).
export async function moderateImage(attachment, topic) {
  let parsed = null
  try { parsed = await parseAttachment(attachment) } catch { }
  if (!parsed || parsed.error || parsed.fileOnly) return { safe: true, skipped: 'unparseable' }
  const mime = parsed.mime || ''
  if (!mime.startsWith('image/')) return { safe: true, skipped: 'not-image' }
  if (!parsed.bytes || parsed.bytes.length === 0) return { safe: true, skipped: 'empty' }
  if (parsed.bytes.length > MAX_VISION_BYTES) return { safe: true, skipped: 'too-large' }

  const v = resolveVision()
  if (!v.key) return { safe: true, skipped: 'no-key' }

  const dataUrl = `data:${mime};base64,${parsed.bytes.toString('base64')}`
  const subject = String(topic || 'civic welfare issues').slice(0, 120)
  const prompt =
    `You are moderating images for a civic welfare community chat titled "${subject}". ` +
    `Judge ONLY what is visible in the image. Reply with strict JSON only, no other text:\n` +
    `{"inappropriate": true|false, "unrelated": true|false}\n` +
    `"inappropriate": true if the image contains nudity, partial nudity, sexual or "romantic" (couple/intimate) imagery, ` +
    `profanity, slurs, hate symbols, abusive text, or anything else unsafe for a public civic platform ` +
    `(extreme gore of real incidents is allowed; porn, "romantic" or sexualised imagery is not). ` +
    `Also read any text written in the image and flag it if it is abusive.\n` +
    `"unrelated": true if the image has nothing to do with real-world civic issues such as "${subject}" ` +
    `(e.g. selfies, personal or "romantic" photos, celebrations, holiday or scenery shots, memes, unrelated advertisements).\n` +
    `"inappropriate" must be true for nudity, partial nudity, sexual or "romantic" (couple/intimate) imagery. ` +
    `Be strict: flag anything sexual, romantic, personal/celebratory, or clearly off-topic for a community about ${subject}.`

  try {
    const deadline = Date.now() + VISION_DEADLINE_MS
    const ctrl = new AbortController()
    const timer = setTimeout(() => ctrl.abort(), VISION_DEADLINE_MS)
    let res = null
    let usedModel = null
    let notOk = null
    let attempts = []
    try {
      // Try each candidate model in order. A fast non-2xx (unknown/retired
      // model name) advances to the next candidate; a 429/5xx or a slow cold
      // start just waits on the single shared deadline so we don't hammer.
      for (const model of v.candidates) {
        if (Date.now() >= deadline) break
        const attempt = await fetch(`${v.base.replace(/\/$/, '')}/chat/completions`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${v.key}`, 'Content-Type': 'application/json' },
          signal: ctrl.signal,
          body: JSON.stringify({
            model,
            temperature: 0,
            max_tokens: 80,
            messages: [
              {
                role: 'user',
                content: [
                  { type: 'text', text: prompt },
                  { type: 'image_url', image_url: { url: dataUrl } },
                ],
              },
            ],
          }),
        })
        usedModel = model
        attempts.push(`${model}:${attempt.status}`)
        if (attempt.ok) { res = attempt; break }
        const code = attempt.status
        if (code === 429 || code >= 500) { notOk = `api-${code}`; break }
      }
    } finally {
      clearTimeout(timer)
    }
    if (!res) return { safe: true, skipped: notOk || 'no-model', model: usedModel, attempts: attempts.join(' ') }
    const data = await res.json()
    const raw = (data?.choices?.[0]?.message?.content || '').trim()
    const json = raw.replace(/^```(?:json)?/i, '').replace(/```$/, '').trim()
    let parsedJson = null
    try { parsedJson = JSON.parse(json) } catch { }
    if (!parsedJson || typeof parsedJson !== 'object') {
      return { safe: true, skipped: 'unparseable-answer', model: usedModel, answer: String(raw).slice(0, 140) }
    }
    if (parsedJson.inappropriate === true) {
      return { safe: false, reason: 'inappropriate', verdict: 'That image contains inappropriate content and cannot be posted.' }
    }
    if (parsedJson.unrelated === true) {
      return { safe: false, reason: 'unrelated', verdict: 'That image looks unrelated to this community.' }
    }
    return { safe: true, checked: true, model: usedModel, answer: String(raw).slice(0, 140) }
  } catch (err) {
    // Fail open: scanning failures/timeouts don't block legitimate images.
    return { safe: true, skipped: 'error', error: String(err?.message || err).slice(0, 120) }
  }
}

// 404-style JSON helper for blocked uploads.
export function blockedResponse(message) {
  return NextResponse.json({ error: message }, { status: 403 })
}