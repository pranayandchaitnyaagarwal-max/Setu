#!/usr/bin/env node
// Resumable translation runner for Adhikar Setu.
//
// Uses the deployed /api/devtranslate route (Groq) to fill every UI + grievance
// string for the 27 new Indian languages, checkpointing each batch to
// scripts/translate-cache/ so a run can be stopped and resumed at any time.
//
//   node scripts/translate-all.mjs                 # fill everything missing
//   node scripts/translate-all.mjs --status        # show coverage only
//   node scripts/translate-all.mjs --only=hne,mag  # specific languages
//   node scripts/translate-all.mjs --ui-only       # skip grievance blocks
//
// Env: BASE_URL (default https://setu-liard.vercel.app), ADMIN_KEY (default ADMIN)
import fs from 'node:fs'
import fsp from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..')
const SRC = path.join(ROOT, 'src', 'lib')
const CACHE = path.join(ROOT, 'scripts', 'translate-cache')

const BASE_URL = (process.env.BASE_URL || 'https://setu-liard.vercel.app').replace(/\/$/, '')
const ADMIN_KEY = process.env.ADMIN_KEY || 'ADMIN'
const CLI_MODEL = (process.argv.find((a) => a.startsWith('--model=')) || '').slice(8)
const PINNED_MODEL = process.env.MODEL || CLI_MODEL
const MODELS = PINNED_MODEL ? [PINNED_MODEL] : ['openai/gpt-oss-120b', 'openai/gpt-oss-20b']
const BATCH_KEYS = 16
const BATCH_CHARS = 2000
const DELAY_MS = 900
const MAX_ATTEMPTS = 30

const NEW_LANGS = {
  bho: ['Bhojpuri', 'भोजपुरी'],
  awa: ['Awadhi', 'अवधी'],
  hne: ['Chhattisgarhi', 'छत्तीसगढ़ी'],
  bgc: ['Haryanvi', 'हरियाणवी'],
  mwr: ['Marwari', 'मारवाड़ी'],
  raj: ['Rajasthani', 'राजस्थानी'],
  mag: ['Magahi', 'मगही'],
  anp: ['Angika', 'अंगिका'],
  bns: ['Bundeli', 'बुंदेली'],
  sck: ['Sadri Nagpuri', 'नागपुरी'],
  kfy: ['Kumaoni', 'कुमाऊँनी'],
  gbm: ['Garhwali', 'गढ़वाली'],
  lus: ['Mizo', 'Mizo ṭawng'],
  kha: ['Khasi', 'Khasi'],
  grt: ['Garo', 'A·chik'],
  tcy: ['Tulu', 'ತುಳು'],
  kfa: ['Kodava', 'ಕೊಡವ'],
  kru: ['Kurukh', 'कुड़ुख'],
  gon: ['Gondi', 'गोंडी'],
  kui: ['Kui', 'କୁଇ'],
  bhb: ['Bhili', 'भीली'],
  hoc: ['Ho', 'हो'],
  unr: ['Mundari', 'मुंडारी'],
  the: ['Tharu', 'थारू'],
  spv: ['Sambalpuri Kosli', 'ସମ୍ବଲପୁରୀ'],
  lad: ['Ladakhi', 'ལ་དྭགས་སྐད'],
  kfr: ['Kutchi', 'કચ્છી'],
}

// ------------------------------- helpers --------------------------------
function loadObj(file) {
  const code = fs
    .readFileSync(file, 'utf8')
    .replace(/^import\s+.*?from\s+['"][^'"]+['"];?\s*$/gm, '')
    .replace(/^export\s+const\s+(\w+)\s*=\s*/gm, 'module.exports.$1 = ')
    .replace(/Object\.assign\(\w+,\s*grievanceTranslations\)/g, '/* wired at runtime */')
    .replace(/;\s*$/, '')
  const mod = { exports: {} }
  new Function('module', 'exports', code)(mod, mod.exports)
  return mod.exports
}

function jsStr(v) {
  return (
    "'" +
    String(v)
      .replace(/\\/g, '\\\\')
      .replace(/'/g, "\\'")
      .replace(/\n/g, '\\n')
      .replace(/\r/g, '')
      .replace(/\u2028/g, '\\u2028')
      .replace(/\u2029/g, '\\u2029') +
    "'"
  )
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

function placeholders(s) {
  return new Set([...String(s).matchAll(/\{[\w]+\}/g)].map((m) => m[0]))
}

function valid(source, translated) {
  if (typeof translated !== 'string' || !translated.trim()) return false
  for (const p of placeholders(source)) if (!translated.includes(p)) return false
  return true
}

async function readJson(file, fallback) {
  try {
    return JSON.parse(await fsp.readFile(file, 'utf8'))
  } catch {
    return fallback
  }
}

async function writeJson(file, value) {
  await fsp.mkdir(path.dirname(file), { recursive: true })
  const tmp = file + '.tmp'
  await fsp.writeFile(tmp, JSON.stringify(value, null, 2))
  await fsp.rename(tmp, file)
}

let modelIdx = 0
let consecutive429 = 0

async function callRoute(target, items) {
  let lastErr = ''
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const model = MODELS[modelIdx % MODELS.length]
    try {
      const res = await fetch(`${BASE_URL}/api/devtranslate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-admin-key': ADMIN_KEY },
        body: JSON.stringify({ target, items, model }),
      })
      if (res.ok) {
        const data = await res.json()
        if (data && data.translations && typeof data.translations === 'object') {
          consecutive429 = 0
          return data.translations
        }
        lastErr = 'bad response shape'
      } else if (res.status === 429) {
        consecutive429++
        modelIdx++
        const detail = await res.text().catch(() => '')
        const m = detail.match(/try again in (?:(\d+)m)?([\d.]+)s/i)
        const full = m ? (Number(m[1] || 0) * 60 + Number(m[2])) * 1000 : 30000
        const wait =
          consecutive429 >= MODELS.length * 2 ? Math.min(full, 20 * 60_000) : Math.min(20_000, full)
        lastErr = `429 ${detail.slice(0, 80)}`
        await sleep(wait + 3000)
        continue
      } else if (res.status >= 500) {
        lastErr = `http ${res.status}`
        await sleep(5000)
        continue
      } else {
        lastErr = `http ${res.status}: ${(await res.text().catch(() => '')).slice(0, 120)}`
      }
    } catch (e) {
      lastErr = String((e && e.message) || e)
    }
    await sleep(Math.min(5000 * (attempt + 1), 30_000))
  }
  throw new Error(`batch failed for ${target}: ${lastErr}`)
}

function chunks(items) {
  const out = []
  let cur = []
  let chars = 0
  for (const it of items) {
    const len = String(it.v).length
    if (cur.length && (cur.length >= BATCH_KEYS || chars + len > BATCH_CHARS)) {
      out.push(cur)
      cur = []
      chars = 0
    }
    cur.push(it)
    chars += len
  }
  if (cur.length) out.push(cur)
  return out
}

// ------------------------------ pipelines -------------------------------
async function translateSet(code, label, items, cacheFile, logPrefix) {
  const cache = await readJson(cacheFile, {})
  const todo = items.filter((it) => !valid(it.v, cache[it.k]))
  if (!todo.length) {
    console.log(`${logPrefix} ${code}: complete (${items.length} keys)`)
    return cache
  }
  console.log(`${logPrefix} ${code}: ${items.length - todo.length}/${items.length} cached, ${todo.length} to go`)

  const batches = chunks(todo)
  let done = items.length - todo.length
  let used = 0
  for (const batch of batches) {
    if (globalThis.MAX_BATCHES && used >= globalThis.MAX_BATCHES) break
    used++
    let res = null
    try {
      res = await callRoute(label, batch)
    } catch (e) {
      console.error(`${logPrefix} ${code}: ${e.message}`)
      continue
    }
    let added = 0
    for (const it of batch) {
      const v = res[it.k]
      if (valid(it.v, v)) {
        cache[it.k] = v.trim()
        added++
      }
    }
    done += added
    await writeJson(cacheFile, cache)
    console.log(`${logPrefix} ${code}: ${done}/${items.length} (${Math.round((done / items.length) * 100)}%) +${added}`)
    await sleep(DELAY_MS)
  }
  const left = items.filter((it) => !valid(it.v, cache[it.k])).length
  if (left) console.log(`${logPrefix} ${code}: ${left} still missing (rerun to retry)`)
  return cache
}

async function writeUiFile(code, cache) {
  const en = loadObj(path.join(SRC, '_t_en.js'))._en
  const keys = Object.keys(en)
  const missing = keys.filter((k) => !valid(en[k], cache[k]))
  if (missing.length) return false
  const lines = [`export const _${code} = {`]
  for (const k of keys) lines.push(`  ${k}: ${jsStr(cache[k])},`)
  lines.push('}')
  await fsp.writeFile(path.join(SRC, `_t_${code}.js`), lines.join('\n') + '\n')
  return true
}

async function main() {
  const args = process.argv.slice(2)
  const status = args.includes('--status')
  const uiOnly = args.includes('--ui-only')
  const maxArg = args.find((a) => a.startsWith('--max-batches='))
  globalThis.MAX_BATCHES = maxArg ? Number(maxArg.slice(14)) : 0
  const onlyArg = args.find((a) => a.startsWith('--only='))
  const only = onlyArg ? new Set(onlyArg.slice(7).split(',').map((s) => s.trim())) : null

  const en = loadObj(path.join(SRC, '_t_en.js'))._en
  const enKeys = Object.keys(en)
  const uiItems = enKeys.map((k) => ({ k, v: en[k] }))

  const gr = loadObj(path.join(SRC, 'translations.js'))
  const enGr = gr.translations.en
  const grItems = []
  for (const [k, v] of Object.entries(enGr)) {
    if (k === 'issues') continue
    if (typeof v === 'string') grItems.push({ k, v })
  }
  for (const [k, v] of Object.entries(enGr.issues)) grItems.push({ k: `issues.${k}`, v })

  const codes = Object.keys(NEW_LANGS).filter((c) => !only || only.has(c))

  if (status) {
    for (const code of codes) {
      const ui = await readJson(path.join(CACHE, `${code}.json`), {})
      const g = await readJson(path.join(CACHE, `grievance-${code}.json`), {})
      const uiDone = uiItems.filter((it) => valid(it.v, ui[it.k])).length
      const grDone = grItems.filter((it) => valid(it.v, g[it.k])).length
      console.log(`${code.padEnd(4)} UI ${uiDone}/${uiItems.length}  grievances ${grDone}/${grItems.length}`)
    }
    return
  }

  console.log(`Target: ${BASE_URL}  languages: ${codes.length}`)
  for (const code of codes) {
    const [name, native] = NEW_LANGS[code]
    const label = `${name} (${native}) (${code})`
    const uiCacheFile = path.join(CACHE, `${code}.json`)
    // Seed cache from an already-complete per-language file (e.g. bho/awa from
    // the earlier gen-translations run) so we don't re-translate finished work.
    try {
      const existing = loadObj(path.join(SRC, `_t_${code}.js`))[`_${code}`]
      if (existing && enKeys.every((k) => existing[k] != null)) {
        const cur = await readJson(uiCacheFile, {})
        if (Object.keys(cur).length < enKeys.length) await writeJson(uiCacheFile, existing)
      }
    } catch {}
    const uiCache = await translateSet(
      code,
      label,
      uiItems,
      uiCacheFile,
      '[ui]'
    )
    const wrote = await writeUiFile(code, uiCache)
    console.log(`[ui] ${code}: ${wrote ? 'wrote src/lib/_t_' + code + '.js' : 'INCOMPLETE — kept cache'}`)

    if (!uiOnly) {
      const gCache = await translateSet(
        code,
        label,
        grItems,
        path.join(CACHE, `grievance-${code}.json`),
        '[gr]'
      )
      const missing = grItems.filter((it) => !valid(it.v, gCache[it.k]))
      console.log(`[gr] ${code}: ${grItems.length - missing.length}/${grItems.length}`)
    }
  }
  console.log('DONE')
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
