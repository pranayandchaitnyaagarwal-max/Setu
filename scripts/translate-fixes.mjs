#!/usr/bin/env node
// Fill UI strings that are still English in one or more languages.
//
// Sources (both free, no developer-side translation):
//   - languages the public Google Translate bridge understands -> translate.googleapis.com
//   - the remaining Indian languages -> the site's own /api/devtranslate (LLM) route
//
// Results are written to src/lib/_t_fix.js, which ui.translations.js overlays
// last. Safe to re-run: already-fixed values are skipped.
//
//   node scripts/translate-fixes.mjs --dry
//   node scripts/translate-fixes.mjs                 # fill everything
//   node scripts/translate-fixes.mjs --only=grt,lus  # one language at a time
import fs from 'node:fs'
import fsp from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..')
const SRC = path.join(ROOT, 'src', 'lib')

const BASE = ['hi','mr','bn','ta','te','kn','ml','gu','pa','as','brx','doi','kok','ks','mai','mni','ne','or','sa','sat','sd','ur']
const EXTRA = ['bho','awa','hne','bgc','mwr','lus','kha','grt']
const ALL = [...BASE, ...EXTRA]

const GOOGLE_LANGS = new Set([
  'hi','mr','bn','ta','te','kn','ml','gu','pa','as','doi','kok','mai','ne','or','sa','sat','sd','ur',
  'bho','awa','mwr','lus','kha',
])
const LLM_TARGET = {
  brx: 'Bodo (बड़ो) (brx)',
  ks: 'Kashmiri (کٲشُر) (ks)',
  mni: 'Meitei (Manipuri) (ꯃꯤꯇꯩ ꠟꯣꯟ) (mni)',
  hne: 'Chhattisgarhi (छत्तीसगढ़ी) (hne)',
  bgc: 'Haryanvi (हरियाणवी) (bgc)',
  lus: 'Mizo (Mizo ṭawng) — write in Latin script, not English',
  kha: 'Khasi — write in Latin script, not English',
  grt: 'Garo (A·chik) language of Meghalaya, India (ISO code grt) — write fluent Garo in Latin script, not English. Examples: "Features" = "Bisi dakgipa", "Sign in" = "Bako pangchak", "Password" = "Kuram", "Problem" = "Jajong", "Solution" = "Fixing".',
}

const DEV_URL = (process.env.DEVTRANSLATE_URL || 'https://sabkaadhikar.com/api/devtranslate').replace(/\/$/, '')
const ADMIN_KEY = process.env.ADMIN_KEY || 'ADMIN'
const LLM_MODELS = (process.env.MODELS || 'openai/gpt-oss-120b,openai/gpt-oss-20b').split(',').map((s) => s.trim())

function loadFile(file) {
  const raw = fs.readFileSync(file, 'utf8')
    .replace(/^import\s+.*?from\s+['"][^'"]+['"];?\s*$/gm, '')
    .replace(/^export\s+const\s+(\w+)\s*=\s*/gm, 'module.exports.$1 = ')
    .replace(/Object\.assign\(\w+,\s*grievanceTranslations\)/g, '/* wired */')
    .replace(/;\s*$/, '')
  const mod = { exports: {} }
  new Function('module', 'exports', raw)(mod, mod.exports)
  return mod.exports
}

function jsStr(v) {
  return "'" + String(v)
    .replace(/\\/g, '\\\\')
    .replace(/'/g, "\\'")
    .replace(/\n/g, '\\n')
    .replace(/\r/g, '')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029') + "'"
}

const KEEP_RES = [
  /\S+@\S+/g,
  /Sabka Adhikar/gi,
  /Sabka adhikar, ek hi setu/gi,
  /Sahayak/gi,
  /Aadhaar/gi,
  /UIDAI/gi,
  /PM-KISAN/gi,
  /MGNREGA/gi,
  /Ayushman Bharat/gi,
  /PM Awas Yojana/gi,
  /CPGRAMS(?: 7\.0)?/gi,
  /PFMS/gi, /NFC/gi, /OTP/gi, /e-KYC/gi, /XML/gi, /PDF/gi, /JPG/gi, /PNG/gi,
  /\bID\b/g, /\bAI\b/g, /Google/gi, /Dashboard/gi, /Peer Connect/gi,
  /Meghalaya Model/gi, /WELF/gi, /\{[\w]+\}/g, /[A-Z]{2,}/g,
]
function needsTranslation(s) {
  if (!s) return false
  let rest = String(s)
  for (const re of KEEP_RES) rest = rest.replace(re, ' ')
  return /[A-Za-z]{3,}/.test(rest)
}

function placeholders(s) {
  return [...String(s).matchAll(/\{[\w]+\}/g)].map((m) => m[0])
}
function valid(src, out) {
  if (typeof out !== 'string' || !out.trim()) return false
  for (const p of placeholders(src)) if (!out.includes(p)) return false
  return true
}

// Low-resource models sometimes echo English back. Reject outputs that are
// mostly unchanged English words for strings that clearly need translation.
const BRAND_WORDS = /\b(Sabka|Adhikar|Sahayak|Aadhaar|UIDAI|PM-KISAN|MGNREGA|Ayushman|Bharat|Awas|Yojana|CPGRAMS|PFMS|OTP|e-KYC|XML|PDF|JPG|PNG|Google|Dashboard|Peer|Connect|Meghalaya|Model|WELF|URL|PDS|AI|ID|SMS|JSON)\b/gi
function mostlyEnglish(src, out) {
  if (!valid(src, out)) return true
  const clean = (s) => String(s).replace(BRAND_WORDS, ' ').toLowerCase().match(/[a-z]{2,}/g) || []
  const outWords = String(out).replace(BRAND_WORDS, ' ').match(/[A-Za-z]{2,}/g) || []
  if (!outWords.length) return false
  const srcWords = new Set(clean(src))
  const same = outWords.filter((w) => srcWords.has(w.toLowerCase())).length
  if (outWords.length === 1) return same === 1
  return same / outWords.length >= 0.5
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

async function googleOne(text, tgt) {
  const endpoint = 'https://translate.googleapis.com/translate_a/single'
  const body = `client=gtx&dt=t&sl=en&tl=${encodeURIComponent(tgt)}&q=${encodeURIComponent(text)}`
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const controller = new AbortController()
      const timer = setTimeout(() => controller.abort(), 12000)
      const res = await fetch(endpoint, {
        method: 'POST',
        signal: controller.signal,
        headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
        body,
      })
      clearTimeout(timer)
      if (!res.ok) { await sleep(800 * (attempt + 1)); continue }
      const data = await res.json()
      const out = Array.isArray(data?.[0]) ? data[0].map((part) => (Array.isArray(part) ? part[0] : '')).join('') : ''
      if (out.trim()) return out.trim()
    } catch { await sleep(800 * (attempt + 1)) }
  }
  return null
}

async function googleTranslateSet(lang, items) {
  const out = {}
  let i = 0
  async function worker() {
    while (i < items.length) {
      const { k, v } = items[i++]
      const res = await googleOne(v, lang)
      if (valid(v, res)) out[k] = res
      else if (res) out[k] = res
      await sleep(120)
    }
  }
  await Promise.all(Array.from({ length: Math.min(4, items.length) }, () => worker()))
  return out
}

let modelIdx = 0
async function llmBatch(target, items) {
  let lastErr = ''
  let waitStreak = 0
  for (let attempt = 0; attempt < 24; attempt++) {
    const model = LLM_MODELS[modelIdx % LLM_MODELS.length]
    try {
      const res = await fetch(DEV_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-admin-key': ADMIN_KEY },
        body: JSON.stringify({ target, items, model }),
      })
      if (res.ok) {
        const data = await res.json()
        if (data?.translations && typeof data.translations === 'object') { waitStreak = 0; return data.translations }
        lastErr = 'bad shape'
      } else if (res.status === 429) {
        const detail = await res.text().catch(() => '')
        const m = detail.match(/try again in (?:(\d+)m)?([\d.]+)s/i)
        const full = m ? (Number(m[1] || 0) * 60 + Number(m[2])) * 1000 : 25000
        waitStreak++
        modelIdx++
        const wait = waitStreak >= LLM_MODELS.length ? Math.min(full, 180000) : Math.min(15000, full)
        console.log(`   429 (${model}) waiting ${Math.round(wait / 1000)}s`)
        await sleep(wait + 2000)
        continue
      } else {
        lastErr = `http ${res.status}: ${(await res.text().catch(() => '')).slice(0, 140)}`
      }
    } catch (e) { lastErr = String(e) }
    await sleep(Math.min(5000 * (attempt + 1), 20000))
  }
  console.error(`   LLM batch failed for ${target}: ${lastErr}`)
  return {}
}

async function llmTranslateSet(lang, items) {
  const target = LLM_TARGET[lang]
  const out = {}
  // Small batches: the route caps output tokens, and low-resource scripts use more tokens per word.
  const chunks = []
  let cur = [], chars = 0
  for (const it of items) {
    const len = String(it.v).length
    if (cur.length && (cur.length >= 14 || chars + len > 1200)) { chunks.push(cur); cur = []; chars = 0 }
    cur.push(it); chars += len
  }
  if (cur.length) chunks.push(cur)
  for (const chunk of chunks) {
    const res = await llmBatch(target, chunk)
    let got = 0
    for (const it of chunk) {
      const v = res[it.k]
      if (valid(it.v, v) && !mostlyEnglish(it.v, v)) { out[it.k] = v.trim(); got++ }
    }
    console.log(`   ${lang}: batch ${got}/${chunk.length}`)
    await sleep(1200)
  }
  return out
}

async function main() {
  const dry = process.argv.includes('--dry')
  const onlyArg = process.argv.find((a) => a.startsWith('--only='))
  const only = onlyArg ? new Set(onlyArg.slice(7).split(',').map((s) => s.trim())) : null

  const en = loadFile(path.join(SRC, '_t_en.js'))._en
  const enKeys = Object.keys(en)
  const missing = loadFile(path.join(SRC, '_t_missing.js')).missingTranslations
  const backfill = (() => { try { return loadFile(path.join(SRC, '_t_backfill.js')).backfillTranslations } catch { return {} } })()
  let fix = {}
  try { fix = loadFile(path.join(SRC, '_t_fix.js')).fixTranslations || {} } catch {}
  for (const l of ALL) fix[l] = fix[l] || {}

  const langs = ALL.filter((l) => !only || only.has(l))

  // Dry run first: show what would be translated.
  if (dry) {
    for (const l of langs) {
      const dict = EXTRA.includes(l)
        ? { ...loadFile(path.join(SRC, `_t_${l}.js`))[`_${l}`] }
        : {
            ...loadFile(path.join(SRC, `_t_${l}.js`))[`_${l}`],
            ...(missing[l] || {}),
            ...(backfill[l] || {}),
          }
      Object.assign(dict, fix[l])
      const need = enKeys.filter((k) => dict[k] === en[k] && needsTranslation(en[k]))
      console.log(`${l.padEnd(4)} ${GOOGLE_LANGS.has(l) ? 'google' : 'llm   '} ${String(need.length).padStart(3)} keys${need.length ? '  e.g. ' + need.slice(0, 5).join(',') : ''}`)
    }
    return
  }

  for (const l of langs) {
    const dict = EXTRA.includes(l)
      ? { ...loadFile(path.join(SRC, `_t_${l}.js`))[`_${l}`] }
      : {
          ...loadFile(path.join(SRC, `_t_${l}.js`))[`_${l}`],
          ...(missing[l] || {}),
          ...(backfill[l] || {}),
        }
    Object.assign(dict, fix[l])
    const items = enKeys.filter((k) => dict[k] === en[k] && needsTranslation(en[k])).map((k) => ({ k, v: en[k] }))
    if (!items.length) { console.log(`${l}: nothing to fix`); continue }
    console.log(`${l}: translating ${items.length} keys via ${GOOGLE_LANGS.has(l) ? 'Google bridge' : 'LLM route'}...`)
    let res = {}
    if (GOOGLE_LANGS.has(l)) {
      res = await googleTranslateSet(l, items)
      for (const it of items) {
        const v = res[it.k]
        if (v && v.trim() === it.v) delete res[it.k]
      }
      // Google sometimes leaves short labels untouched; try the LLM for those.
      const left = items.filter((it) => !res[it.k])
      if (left.length && LLM_TARGET[l]) {
        const extra = await llmTranslateSet(l, left)
        Object.assign(res, extra)
      }
    } else {
      res = await llmTranslateSet(l, items)
    }
    let got = 0
    for (const it of items) {
      const v = res[it.k]
      // Reject outputs that just echo English for a string that clearly needs translation.
      if (typeof v === 'string' && v.trim() && v.trim() !== it.v && valid(it.v, v) && !mostlyEnglish(it.v, v)) {
        fix[l][it.k] = v.trim()
        got++
      }
    }
    console.log(`${l}: fixed ${got}/${items.length}`)
  }

  // Write _t_fix.js
  const lines = [
    '// Generated corrections for UI values that were left in English in one or',
    '// more languages. Filled by scripts/translate-fixes.mjs using the free Google',
    '// Translate bridge (where the language is supported) and the site\'s LLM',
    '// translation route for the rest. Overlaid last in ui.translations.js.',
    'export const fixTranslations = {',
  ]
  for (const l of ALL) {
    const entries = Object.entries(fix[l] || {})
    if (!entries.length) continue
    lines.push(`  ${l}: {`)
    for (const [k, v] of entries) lines.push(`    ${k}: ${jsStr(v)},`)
    lines.push('  },')
  }
  lines.push('}')
  await fsp.writeFile(path.join(SRC, '_t_fix.js'), lines.join('\n') + '\n')
  console.log('wrote src/lib/_t_fix.js')
}

main().catch((e) => { console.error(e); process.exit(1) })
