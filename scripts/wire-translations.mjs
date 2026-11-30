#!/usr/bin/env node
// Wire completed translations into the app.
// Run after `scripts/translate-all.mjs` has finished (all 27 languages at 376/376).
import fs from 'node:fs'
import fsp from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..')
const SRC = path.join(ROOT, 'src', 'lib')
const CACHE = path.join(ROOT, 'scripts', 'translate-cache')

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

function loadObj(file) {
  const code = fs.readFileSync(file, 'utf8')
    .replace(/^import\s+.*?from\s+['"][^'"]+['"];?\s*$/gm, '')
    .replace(/^export\s+const\s+(\w+)\s*=\s*/gm, 'module.exports.$1 = ')
    .replace(/Object\.assign\(\w+,\s*grievanceTranslations\)/g, '/* wired at runtime */')
    .replace(/;\s*$/, '')
  const mod = { exports: {} }
  new Function('module', 'exports', code)(mod, mod.exports)
  return mod.exports
}

function jsStr(v) {
  return "'" + String(v).replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\n/g, '\\n').replace(/\r/g, '').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029') + "'"
}

async function readJson(file, fallback) {
  try { return JSON.parse(await fsp.readFile(file, 'utf8')) } catch { return fallback }
}

function valid(src, tr) { return typeof tr === 'string' && tr.trim() !== '' }

// 1. ensure every complete language has a _t_<code>.js file
const en = loadObj(path.join(SRC, '_t_en.js'))._en
const enKeys = Object.keys(en)
const complete = []
for (const code of Object.keys(NEW_LANGS)) {
  const cache = await readJson(path.join(CACHE, `${code}.json`), {})
  const ok = enKeys.every((k) => valid(en[k], cache[k]))
  if (!ok) { console.log(`${code}: INCOMPLETE, skipping`); continue }
  complete.push(code)
  const outFile = path.join(SRC, `_t_${code}.js`)
  if (!fs.existsSync(outFile)) {
    const lines = [`export const _${code} = {`]
    for (const k of enKeys) lines.push(`  ${k}: ${jsStr(cache[k])},`)
    lines.push('}')
    await fsp.writeFile(outFile, lines.join('\n') + '\n')
    console.log(`${code}: wrote ${outFile}`)
  }
}

// 2. build grievance block module
const gr = loadObj(path.join(SRC, 'translations.js'))
const enGr = gr.translations.en
const grKeys = []
for (const k of Object.keys(enGr)) if (k !== 'issues' && typeof enGr[k] === 'string') grKeys.push(k)
for (const k of Object.keys(enGr.issues)) grKeys.push(`issues.${k}`)

const grievanceBlocks = {}
for (const code of complete) {
  const cache = await readJson(path.join(CACHE, `grievance-${code}.json`), {})
  const block = {}
  let ok = true
  for (const k of grKeys) {
    const v = cache[k]
    if (!valid(enGr[k.startsWith('issues.') ? k : k], v)) { ok = false; break }
    if (k.startsWith('issues.')) {
      if (!block.issues) block.issues = {}
      block.issues[k.slice(7)] = v
    } else block[k] = v
  }
  if (ok) grievanceBlocks[code] = block
}
const gLines = ['// Generated grievance (report-a-problem) translations for the 27 new languages.', 'export const grievanceTranslations = {']
for (const code of Object.keys(grievanceBlocks)) {
  gLines.push(`  ${code}: {`)
  const b = grievanceBlocks[code]
  for (const k of grKeys) {
    if (k === 'issues' || k.startsWith('issues.')) continue
    gLines.push(`    ${k}: ${jsStr(b[k])},`)
  }
  if (b.issues) {
    gLines.push('    issues: {')
    for (const ik of Object.keys(b.issues)) gLines.push(`      ${JSON.stringify(ik)}: ${jsStr(b.issues[ik])},`)
    gLines.push('    },')
  }
  gLines.push('  },')
}
gLines.push('}')
await fsp.writeFile(path.join(SRC, '_g_new.js'), gLines.join('\n') + '\n')
console.log(`wrote _g_new.js with ${Object.keys(grievanceBlocks).length} languages`)

// 3. ui.translations.js wiring
const uiPath = path.join(SRC, 'ui.translations.js')
let ui = await fsp.readFile(uiPath, 'utf8')
// insert imports after the _ur import line (if not already)
for (const code of complete) {
  const imp = `import { _${code} } from './_t_${code}'`
  if (!ui.includes(imp)) {
    ui = ui.replace("import { _ur } from './_t_ur'\n", `import { _ur } from './_t_ur'\n${imp}\n`)
  }
  const entry = `  ${code}: _${code},`
  if (!ui.includes(entry)) {
    ui = ui.replace("  ur: _ur,\n", `  ur: _ur,\n${entry}\n`)
  }
}
await fsp.writeFile(uiPath, ui)
console.log('updated ui.translations.js')

// 4. translations.js wiring: languageOptions entries + grievance merge
const trPath = path.join(SRC, 'translations.js')
let tr = await fsp.readFile(trPath, 'utf8')
// add import for grievanceTranslations if missing
if (!tr.includes("from './_g_new'")) {
  tr = `import { grievanceTranslations } from './_g_new'\n` + tr
}
// insert new languageOptions entries before the closing of the array.
// Find the ur entry line and append after it.
const urLine = "  { code: 'ur', label: '????' },"
// fallback: locate the line containing code: 'ur'
const lines = tr.split('\n')
let insertedOpts = false
for (let i = 0; i < lines.length; i++) {
  if (lines[i].includes("code: 'ur'")) {
    const indent = lines[i].match(/^ */)[0]
    const newEntries = complete.map((code) => {
      const native = NEW_LANGS[code][1]
      return `${indent}{ code: ${JSON.stringify(code)}, label: ${JSON.stringify(native)} },`
    })
    lines.splice(i + 1, 0, ...newEntries)
    insertedOpts = true
    break
  }
}
tr = lines.join('\n')
// append merge at end of file
if (!tr.includes('Object.assign(translations, grievanceTranslations)')) {
  tr += `\nObject.assign(translations, grievanceTranslations)\n`
}
await fsp.writeFile(trPath, tr)
console.log('updated translations.js')

console.log(`DONE: wired ${complete.length} languages`)
