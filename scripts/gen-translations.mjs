#!/usr/bin/env node
// Dev-only translation generator. Reads _t_en.js, backfills the missing keys in
// the 22 existing languages, and produces full _t_<code>.js dictionaries for the
// new Indian languages, using the temp /api/devtranslate route (which has the
// real LLM key on the server). Outputs grievance blocks + wiring snippets too.
import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..')
const SRC = path.join(ROOT, 'src', 'lib')

const PROD = process.env.PROD_URL || 'https://sabka-adhikar.vercel.app/api/devtranslate'
const ADMIN_KEY = process.env.ADMIN_KEY || 'ADMIN'
const MODELS = (process.env.MODELS || 'openai/gpt-oss-120b,openai/gpt-oss-20b').split(',').map((s) => s.trim())
let modelIdx = 0
const CONCURRENCY = 3
const STAGGER_MS = 900
const BATCH = 30

// ---- tiny ESM->CJS requirement for pure-object translation files -------
async function loadObj(file) {
  const raw = await fs.readFile(file, 'utf8')
  const code = raw
    .replace(/^export\s+const\s+(\w+)\s*=\s*/gm, 'module.exports.$1 = ')
    .replace(/;\s*$/, '')
  const mod = { exports: {} }
  new Function('module', 'exports', code)(mod, mod.exports)
  return mod.exports
}

function jsStr(v) {
  return "'" + String(v)
    .replace(/\\/g, '\\\\')
    .replace(/'/g, "\\'")
    .replace(/\//g, '/')
    .replace(/\n/g, '\\n')
    .replace(/\r/g, '')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029') + "'"
}

// Language code -> human name (+ native script hint for the LLM).
const NEW_LANGS = {
  bho: 'Bhojpuri (भोजपुरी)',
  awa: 'Awadhi (अवधी)',
  hne: 'Chhattisgarhi (छत्तीसगढ़ी)',
  bgc: 'Haryanvi (हरियाणवी)',
  mwr: 'Marwari (मारवाड़ी)',
  raj: 'Rajasthani (राजस्थानी)',
  mag: 'Magahi (मगही)',
  anp: 'Angika (अंगिका)',
  bns: 'Bundeli (बुंदेली)',
  sck: 'Sadri Nagpuri (नागपुरी)',
  kfy: 'Kumaoni (कुमाऊँनी)',
  gbm: 'Garhwali (गढ़वाली)',
  lus: 'Mizo (Mizo ṭawng)',
  kha: 'Khasi (Khasi)',
  grt: 'Garo (A·chikku)',
  tcy: 'Tulu (ತುಳು)',
  kfa: 'Kodava (ಕೊಡವ)',
  kru: 'Kurukh (कुड़ुख)',
  gon: 'Gondi (गोंडी)',
  kui: 'Kui (Kui)',
  bhb: 'Bhili Bhilodi (भीली)',
  hoc: 'Ho (हो)',
  unr: 'Mundari (मुंडारी)',
  the: 'Tharu (थारू)',
  spv: 'Sambalpuri Kosli (ସମ୍ବଲପୁରୀ)',
  lad: 'Ladakhi (ལདཀ)',
  kfr: 'Kachhi Kutchi (કચ્છી)',
}
const EXISTING = ['hi','mr','bn','ta','te','kn','ml','gu','pa','as','brx','doi','kok','ks','mai','mni','ne','or','sa','sat','sd','ur']

// ---------- LLM call ----------
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

async function translateBatch(target, items) {
  let lastErr = ''
  let consecutive429 = 0
  for (let attempt = 0; attempt < 14; attempt++) {
    if (attempt) await sleep(6000 * Math.min(attempt, 4))
    try {
      const res = await fetch(PROD, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-admin-key': ADMIN_KEY },
        body: JSON.stringify({ target, items, model: MODELS[modelIdx % MODELS.length] }),
      })
      if (res.ok) {
        const data = await res.json()
        if (data && typeof data === 'object' && data.translations) { modelIdx++; return data.translations }
        lastErr = `bad shape: ${JSON.stringify(data).slice(0,120)}`
      } else if (res.status === 429) {
        consecutive429++
        const model = MODELS[modelIdx % MODELS.length]
        lastErr = `429 (${model})`
        modelIdx++
        const detail = await res.text().catch(() => '')
        const m = detail.match(/try again in (\d+)m([\d.]+)s/i)
        // Short wait while rotating between models; full cooldown once we've hit 429
        // on every model in the pool.
        const full = m ? (Number(m[1]) * 60 + Number(m[2])) * 1000 : 30000
        const wait = consecutive429 >= MODELS.length ? Math.min(full, 1800000) : Math.min(20000, full)
        if (consecutive429 >= MODELS.length) console.error(`  [429 all models] ${detail.slice(0, 120)} — waiting ${Math.round(wait / 1000)}s`)
        await sleep(wait + 4000)
        continue
      } else if (res.status >= 500) {
        lastErr = `http ${res.status}: ${(await res.text()).slice(0,120)}`
        await sleep(6000)
        continue
      } else {
        lastErr = `http ${res.status}: ${(await res.text()).slice(0,120)}`
      }
    } catch (e) {
      lastErr = String(e && e.message ? e.message : e)
    }
  }
  throw new Error(`translate failed for ${target} batch: ${lastErr}`)
}

async function translateItems(target, items) {
  // items: [{k,v}, ...] — process in ordered batches; retry unreturned keys once.
  const out = {}
  let missing = [...items]
  for (let i = 0; i < missing.length; i += BATCH) {
    const chunk = missing.slice(i, i + BATCH)
    const res = await translateBatch(target, chunk)
    for (const it of chunk) {
      if (res[it.k] != null) out[it.k] = res[it.k]
    }
    await sleep(1600)
  }
  // second pass for dropped/mangled keys
  missing = items.filter((it) => out[it.k] == null)
  for (let i = 0; i < missing.length; i += BATCH) {
    const chunk = missing.slice(i, i + BATCH)
    const res = await translateBatch(target, chunk)
    for (const it of chunk) {
      if (res[it.k] != null) out[it.k] = res[it.k]
    }
    await sleep(1600)
  }
  return out
}

// ---------- main ----------
async function main() {
  const enExport = await loadObj(path.join(SRC, '_t_en.js'))
  const enFile = enExport._en
  const enKeys = Object.keys(enFile)

  console.log(`EN keys: ${enKeys.length}`)

  // Sanity: ensure the "22 language" copy is already updated in _en.
  if (enFile.whyLangDesc.includes('22+')) console.warn('!! _en whyLangDesc still says 22+')
  if (enFile.sahayakLanguages.includes('22 Indian')) console.warn('!! _en sahayakLanguages still says 22')

  // ---------- Part A: backfill missing keys in the 22 existing languages ----------
  const callbackAdditionKeys = ['whyLangDesc'] // refresh the language-count line everywhere
  const backfill = {}
  try { Object.assign(backfill, (await loadObj(path.join(SRC, '_t_backfill.js'))).backfillTranslations || {}) } catch {}
  for (const code of EXISTING) {
    let base = {}
    try { base = (await loadObj(path.join(SRC, `_t_${code}.js`)))[`_${code}`] || {} } catch {}
    let missing = {}
    try { missing = (await loadObj(path.join(SRC, '_t_missing.js'))).missingTranslations || {} } catch {}
    const missMap = missing[code] || {}
    const already = backfill[code] || {}
    const have = new Set([...Object.keys(base), ...Object.keys(missMap), ...Object.keys(already)])
    const need = enKeys.filter((k) => !have.has(k))
    for (const k of callbackAdditionKeys) {
      if (!need.includes(k)) need.push(k)
    }
    if (!need.length) { console.log(`${code}: up to date`); continue }
    console.log(`${code}: backfilling ${need.length} keys`)
    const items = need.map((k) => ({ k, v: enFile[k] }))
    const res = await translateItems(NEW_LANGS[code] ? `${NEW_LANGS[code]} (${code})` : code, items)
    backfill[code] = backfill[code] || {}
    for (const k of need) {
      if (res[k] != null) backfill[code][k] = res[k]
      else if (backfill[code][k] == null && base[k] == null && missMap[k] == null) console.warn(`  ${code}.${k} still missing after retry`)
    }
  }

  // Write _t_backfill.js (existing languages only).
  {
    const lines = ['// Generated backfill for keys added to _t_en.js after the original per-language', 
      '// step. Overlaid AFTER _t_missing in ui.translations.js so the 46 impacted keys', 
      '// (peer/feedback/sahayak/support + whyLangDesc count) render in every language.',
      'export const backfillTranslations = {']
    for (const code of EXISTING) {
      const map = backfill[code]
      if (!map || !Object.keys(map).length) continue
      lines.push(`  ${code}: {`)
      for (const k of Object.keys(map)) lines.push(`    ${k}: ${jsStr(map[k])},`)
      lines.push('  },')
    }
    lines.push('}')
    await fs.writeFile(path.join(SRC, '_t_backfill.js'), lines.join('\n') + '\n')
    console.log('WROTE _t_backfill.js')
  }

  // ---------- Part B: full dicts for the 27 new languages ----------
  const allItems = enKeys.map((k) => ({ k, v: enFile[k] }))
  for (const code of Object.keys(NEW_LANGS)) {
    const target = NEW_LANGS[code]
    const outFile = path.join(SRC, `_t_${code}.js`)
    try {
      const existing = (await loadObj(outFile))[`_${code}`] || {}
      if (enKeys.every((k) => existing[k] != null)) {
        console.log(`${code}: up to date (${enKeys.length} keys)`)
        continue
      }
    } catch {}
    console.log(`generating ${code} (${target})...`)
    const res = await translateItems(target, allItems)
    const missingAfter = allItems.filter((it) => res[it.k] == null)
    console.log(`  ${code}: ${Object.keys(res).length}/${enKeys.length} keys${missingAfter.length ? `, MISSING ${missingAfter.length}` : ''}`)
    const lines = [`export const _${code} = {`]
    for (const k of enKeys) {
      if (res[k] != null) lines.push(`  ${k}: ${jsStr(res[k])},`)
      else lines.push(`  ${k}: ${jsStr(enFile[k])},`) // safe fallback keeps build valid
    }
    lines.push('}')
    await fs.writeFile(outFile, lines.join('\n') + '\n')
  }
  console.log('DONE new-language dicts')

  // ---------- Part C: grievance dicts for new languages ----------
  const gr = await loadObj(path.join(SRC, 'translations.js'))
  const enGR = (gr.translations || {}).en || gr.en
  const grItems = []
  for (const k of Object.keys(enGR)) {
    if (k === 'issues') continue
    if (typeof enGR[k] === 'string') grItems.push({ k, v: enGR[k] })
  }
  for (const k of Object.keys(enGR.issues)) grItems.push({ k: `issues.${k}`, v: enGR.issues[k] })
  await fs.mkdir(path.join(ROOT, 'scripts', 'out'), { recursive: true })
  const grFile = path.join(ROOT, 'scripts', 'out', 'grievance-blocks.json')
  let grievanceBlocks = {}
  try { grievanceBlocks = JSON.parse(await fs.readFile(grFile, 'utf8')) } catch {}
  for (const code of Object.keys(NEW_LANGS)) {
    if (grievanceBlocks[code] && grItems.every((it) => {
      const k = it.k.startsWith('issues.') ? `issues.${it.k.slice(7)}` : it.k
      return grievanceBlocks[code][it.k] != null
    })) {
      console.log(`${code}: grievance up to date`)
      continue
    }
    const res = await translateItems(NEW_LANGS[code], grItems)
    const block = {}
    for (const it of grItems) {
      if (res[it.k] != null) {
        if (it.k.startsWith('issues.')) {
          if (!block.issues) block.issues = {}
          block.issues[it.k.slice(7)] = res[it.k]
        } else {
          block[it.k] = res[it.k]
        }
      }
    }
    grievanceBlocks[code] = block
  }
  await fs.writeFile(grFile, JSON.stringify(grievanceBlocks, null, 2) + '\n')
  console.log('DONE grievance blocks')

  // ---------- summary ----------
  const langCodes = ['en', ...EXISTING, ...Object.keys(NEW_LANGS)]
  console.log(`\nTotal languages: ${langCodes.length}`)
  console.log('New: ' + Object.keys(NEW_LANGS).join(', '))
}

main().catch((e) => { console.error(e); process.exit(1) })