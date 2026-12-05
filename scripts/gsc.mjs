#!/usr/bin/env node
// Google Search Console: submit sitemaps and read index status.
//
// Auth, one of:
//   GSC_SA_JSON=/path/to/service-account.json   (persistent; recommended)
//   GSC_ACCESS_TOKEN=ya29...                    (short-lived, ~1 hour)
//
// Usage:
//   node gsc.mjs sites                 list verified properties
//   node gsc.mjs submit                submit sitemap for SITE
//   node gsc.mjs list                  list submitted sitemaps + status
//   node gsc.mjs inspect <url>         index status for one URL
//
// Env:
//   SITE=sc-domain:sabkaadhikar.com    (default)
//   SITEMAP=https://sabkaadhikar.com/sitemap.xml (default)

import fs from 'node:fs'
import crypto from 'node:crypto'

const SITE = process.env.SITE || 'sc-domain:sabkaadhikar.com'
const SITEMAP = process.env.SITEMAP || 'https://sabkaadhikar.com/sitemap.xml'
const SCOPE = 'https://www.googleapis.com/auth/webmasters'

function b64url(input) {
  return Buffer.from(input).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

async function tokenFromServiceAccount(path) {
  const key = JSON.parse(fs.readFileSync(path, 'utf8'))
  const now = Math.floor(Date.now() / 1000)
  const header = b64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }))
  const claim = b64url(JSON.stringify({
    iss: key.client_email,
    scope: SCOPE,
    aud: 'https://oauth2.googleapis.com/token',
    exp: now + 3600,
    iat: now,
  }))
  const signer = crypto.createSign('RSA-SHA256')
  signer.update(`${header}.${claim}`)
  const signature = signer.sign(key.private_key, 'base64')
    .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')

  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion: `${header}.${claim}.${signature}`,
    }),
  })
  const json = await res.json()
  if (!res.ok) throw new Error(`token exchange failed: ${res.status} ${JSON.stringify(json)}`)
  return json.access_token
}

async function getToken() {
  if (process.env.GSC_SA_JSON) return tokenFromServiceAccount(process.env.GSC_SA_JSON)
  if (process.env.GSC_ACCESS_TOKEN) return process.env.GSC_ACCESS_TOKEN
  throw new Error(
    'No credentials. Set GSC_SA_JSON (service account key file) or GSC_ACCESS_TOKEN.'
  )
}

const enc = (s) => encodeURIComponent(s)

async function api(path, init = {}) {
  const token = await getToken()
  const res = await fetch(`https://www.googleapis.com/webmasters/v3${path}`, {
    ...init,
    headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json', ...(init.headers || {}) },
  })
  const text = await res.text()
  let body
  try { body = JSON.parse(text) } catch { body = text }
  return { status: res.status, ok: res.ok, body }
}

const cmd = process.argv[2] || 'sites'

if (cmd === 'sites') {
  const r = await api('/sites')
  if (!r.ok) { console.error(r.status, JSON.stringify(r.body)); process.exit(1) }
  for (const s of r.body.siteEntry || []) {
    console.log(`${s.permissionLevel.padEnd(16)} ${s.siteUrl}`)
  }
}

if (cmd === 'submit') {
  const r = await api(`/sites/${enc(SITE)}/sitemaps/${enc(SITEMAP)}`, { method: 'PUT' })
  console.log(r.status, r.status === 200 ? 'submitted' : JSON.stringify(r.body))
}

if (cmd === 'list') {
  const r = await api(`/sites/${enc(SITE)}/sitemaps`)
  if (!r.ok) { console.error(r.status, JSON.stringify(r.body)); process.exit(1) }
  for (const s of r.body.sitemap || []) {
    console.log(`${s.path}  lastDownloaded=${s.lastDownloaded || '-'}  errors=${s.errors || 0}  warnings=${s.warnings || 0}`)
    for (const c of s.contents || []) console.log(`   ${c.type}: ${c.submitted} submitted, ${c.indexed ?? '?'} indexed`)
  }
}

if (cmd === 'inspect') {
  const url = process.argv[3]
  if (!url) { console.error('usage: node gsc.mjs inspect <url>'); process.exit(1) }
  const token = await getToken()
  const res = await fetch('https://searchconsole.googleapis.com/v1/urlInspection/index:inspect', {
    method: 'POST',
    headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
    body: JSON.stringify({ inspectionUrl: url, siteUrl: SITE }),
  })
  const body = await res.json()
  const r = body.inspectionResult?.indexStatusResult || {}
  console.log(`${res.status} ${url}`)
  console.log(`  verdict: ${r.verdict || '-'}`)
  console.log(`  coverageState: ${r.coverageState || '-'}`)
  console.log(`  indexingState: ${r.indexingState || '-'}`)
  console.log(`  lastCrawlTime: ${r.lastCrawlTime || '-'}`)
  console.log(`  pageFetchState: ${r.pageFetchState || '-'}`)
  console.log(`  robotsTxtState: ${r.robotsTxtState || '-'}`)
}
