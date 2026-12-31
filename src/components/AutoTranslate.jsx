'use client'

import { useEffect } from 'react'
import { useLanguage } from '@/lib/language'
import { uiTranslations } from '@/lib/ui.translations'
import { translations as contentTranslations, languageOptions } from '@/lib/translations'
import { isGoogleLang } from '@/lib/googleTranslate'

// Translates the parts of the page that are written directly in JSX (server-
// rendered guides, policy pages, footer links, nav labels, hero cards, etc.)
// whenever a non-English language is selected. Strings that already come from
// the shipped UI dictionaries are left alone; everything else is sent in
// batches to /api/translate (free Google bridge, with the LLM fallback for the
// languages Google does not cover) and cached per language in localStorage.

const SKIP_TAGS = new Set([
  'SCRIPT', 'STYLE', 'NOSCRIPT', 'CODE', 'PRE', 'TEXTAREA', 'SVG', 'KBD', 'SAMP', 'VAR', 'IFRAME', 'OBJECT', 'CANVAS',
])
const SKIP_SELECTOR =
  '[data-no-translate],[translate="no"],.notranslate,[data-auto-translate-skip],[contenteditable="true"]'
const ATTRS = ['placeholder', 'aria-label', 'title', 'alt']

// Characters from scripts other than Latin: if a string already contains them
// it has been translated by the dictionary layer and must not be re-translated.
const NON_LATIN =
  /[\u0600-\u06FF\u0750-\u077F\u0900-\u0DFF\u0E00-\u0E7F\u0F00-\u0FFF\u1700-\u171F\u1A00-\u1A1F\u1C50-\u1C7F\uA9E0-\uAA7F\uABC0-\uABFF\uFB50-\uFDFF\uFE70-\uFEFF]/

// Proper nouns, acronyms and placeholders that should stay as written.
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

function needsTranslation(text) {
  if (!text || text.length < 2) return false
  if (!/[A-Za-z]/.test(text)) return false
  if (NON_LATIN.test(text)) return false
  let rest = text
  for (const re of KEEP_RES) rest = rest.replace(re, ' ')
  return /[A-Za-z]{3,}/.test(rest)
}

export default function AutoTranslate() {
  const { lang } = useLanguage()

  useEffect(() => {
    if (typeof window === 'undefined' || !lang || lang === 'en') return
    if (!languageOptions.some((o) => o.code === lang)) return

    let cancelled = false
    let observer = null
    let scanTimer = null
    let flushTimer = null
    let saveTimer = null
    let retryTimer = null
    let flushing = false
    let dirty = false

    const storageKey = 'at3_' + lang
    const cache = new Map()
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) || '{}')
      if (saved && typeof saved === 'object') {
        for (const [k, v] of Object.entries(saved)) {
          if (typeof v === 'string' && v) cache.set(k, v)
        }
      }
    } catch { }

    // Values produced by the shipped UI dictionaries for this language.
    const translatedValues = new Set()
    const addValues = (obj) => {
      if (!obj) return
      for (const v of Object.values(obj)) {
        if (typeof v === 'string') translatedValues.add(v)
        else if (v && typeof v === 'object') {
          for (const vv of Object.values(v)) if (typeof vv === 'string') translatedValues.add(vv)
        }
      }
    }
    addValues(uiTranslations[lang])
    addValues(contentTranslations[lang])

    const origText = new WeakMap()
    const lastText = new WeakMap()
    const origAttr = new WeakMap()
    const lastAttr = new WeakMap()
    const modifiedText = new Set()
    const modifiedAttr = new Set()

    const pending = new Set()
    const attempted = new Set()
    const tries = new Map()

    function persist() {
      try {
        let entries = [...cache.entries()]
        if (entries.length > 2500) entries = entries.slice(-2500)
        localStorage.setItem(storageKey, JSON.stringify(Object.fromEntries(entries)))
        dirty = false
      } catch { }
    }

    function scheduleSave() {
      dirty = true
      if (saveTimer) return
      saveTimer = setTimeout(() => {
        saveTimer = null
        persist()
      }, 400)
    }

    function queue(text) {
      if (attempted.has(text) || cache.has(text)) return
      pending.add(text)
      if (!flushTimer && !flushing) {
        flushTimer = setTimeout(() => {
          flushTimer = null
          flush()
        }, 30)
      }
    }

    async function flush() {
      if (cancelled || flushing || !pending.size) return
      flushing = true
      const google = isGoogleLang(lang)
      const maxItems = google ? 20 : 10
      const maxChars = google ? 1400 : 550
      const batch = []
      let chars = 0
      for (const text of pending) {
        if (batch.length >= maxItems) break
        if (batch.length && chars + text.length > maxChars) break
        batch.push(text)
        chars += text.length
        pending.delete(text)
      }
      batch.forEach((t) => attempted.add(t))
      try {
        const res = await fetch('/api/translate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ texts: batch, tgt: lang }),
        })
        if (!res.ok) throw new Error('HTTP ' + res.status)
        const data = await res.json()
        const arr = Array.isArray(data?.translations) ? data.translations : []
        let changed = false
        batch.forEach((src, i) => {
          const out = arr[i]
          if (typeof out === 'string' && out.trim() && out.trim() !== src) {
            cache.set(src, out.trim())
            changed = true
          }
        })
        // "provider: none" means every source failed (e.g. the LLM was rate
        // limited). Retry instead of treating the English text as translated.
        if (changed) scheduleSave()
        const failed = !changed && data?.provider === 'none'
        flushing = false
        if (failed) retryBatch()
        else if (!cancelled) scan()
      } catch {
        retryBatch()
      }
      function retryBatch() {
        let soonest = Infinity
        batch.forEach((text) => {
          const n = (tries.get(text) || 0) + 1
          tries.set(text, n)
          if (n <= 8) {
            attempted.delete(text)
            soonest = Math.min(soonest, Math.min(15000, 3000 * n))
          }
        })
        flushing = false
        if (cancelled || soonest === Infinity) return
        if (retryTimer) clearTimeout(retryTimer)
        retryTimer = setTimeout(() => {
          retryTimer = null
          scan()
        }, soonest)
      }
    }

    function scan() {
      if (cancelled || !document.documentElement) return
      const walker = document.createTreeWalker(document.documentElement, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
        acceptNode(node) {
          if (node.nodeType === Node.ELEMENT_NODE) {
            if (SKIP_TAGS.has(node.tagName)) return NodeFilter.FILTER_REJECT
            if (node.matches && node.matches(SKIP_SELECTOR)) return NodeFilter.FILTER_REJECT
            return NodeFilter.FILTER_SKIP
          }
          return NodeFilter.FILTER_ACCEPT
        },
      })

      const textOps = []
      const attrOps = []
      let node
      while ((node = walker.nextNode())) {
        if (node.nodeType === Node.TEXT_NODE) {
          if (!node.parentElement) continue
          const raw = node.nodeValue
          if (!raw || !raw.trim()) continue
          const applied = lastText.get(node)
          if (applied !== undefined && raw === applied) continue
          let orig = origText.get(node)
          if (orig === undefined || raw !== orig) {
            // First sight, or the framework replaced the text after us.
            orig = raw
            origText.set(node, orig)
            lastText.delete(node)
          }
          const trimmed = orig.trim()
          if (!trimmed || trimmed.length > 6000) continue
          if (!needsTranslation(trimmed) || translatedValues.has(trimmed)) continue
          const tr = cache.get(trimmed)
          if (tr != null) {
            const at = orig.indexOf(trimmed)
            const next = orig.slice(0, at) + tr + orig.slice(at + trimmed.length)
            if (raw !== next) textOps.push([node, next])
          } else {
            queue(trimmed)
          }
        } else {
          for (const attr of ATTRS) {
            if (!node.hasAttribute(attr)) continue
            const raw = node.getAttribute(attr)
            if (!raw || !raw.trim()) continue
            const appliedMap = lastAttr.get(node)
            const applied = appliedMap && appliedMap.get(attr)
            if (applied !== undefined && raw === applied) continue
            let origMap = origAttr.get(node)
            if (!origMap) {
              origMap = new Map()
              origAttr.set(node, origMap)
            }
            let orig = origMap.get(attr)
            if (orig === undefined || raw !== orig) {
              orig = raw
              origMap.set(attr, orig)
              if (appliedMap) appliedMap.delete(attr)
            }
            const trimmed = orig.trim()
            if (!needsTranslation(trimmed) || translatedValues.has(trimmed)) continue
            const tr = cache.get(trimmed)
            if (tr != null) {
              const next = orig.replace(trimmed, tr)
              if (raw !== next) attrOps.push([node, attr, next])
            } else {
              queue(trimmed)
            }
          }
        }
      }

      if (!textOps.length && !attrOps.length) return
      if (observer) observer.disconnect()
      for (const [n, val] of textOps) {
        if (!n.isConnected) continue
        n.nodeValue = val
        lastText.set(n, val)
        modifiedText.add(n)
      }
      for (const [el, attr, val] of attrOps) {
        if (!el.isConnected) continue
        el.setAttribute(attr, val)
        let appliedMap = lastAttr.get(el)
        if (!appliedMap) {
          appliedMap = new Map()
          lastAttr.set(el, appliedMap)
        }
        appliedMap.set(attr, val)
        modifiedAttr.add(el)
      }
      observe()
    }

    function observe() {
      if (cancelled || !document.documentElement) return
      if (!observer) {
        observer = new MutationObserver(() => {
          if (cancelled || scanTimer) return
          scanTimer = setTimeout(() => {
            scanTimer = null
            scan()
          }, 140)
        })
      }
      observer.observe(document.documentElement, {
        childList: true,
        subtree: true,
        characterData: true,
        attributes: true,
        attributeFilter: ATTRS,
      })
    }

    function restore() {
      if (observer) observer.disconnect()
      for (const n of modifiedText) {
        try {
          if (!n.isConnected) continue
          const orig = origText.get(n)
          const applied = lastText.get(n)
          if (orig !== undefined && n.nodeValue === applied) n.nodeValue = orig
        } catch { }
      }
      for (const el of modifiedAttr) {
        try {
          if (!el.isConnected) continue
          const origMap = origAttr.get(el)
          const lastMap = lastAttr.get(el)
          if (!origMap) continue
          for (const [attr, orig] of origMap) {
            if (lastMap && el.getAttribute(attr) === lastMap.get(attr)) el.setAttribute(attr, orig)
          }
        } catch { }
      }
    }

    scan()
    observe()

    return () => {
      cancelled = true
      if (scanTimer) clearTimeout(scanTimer)
      if (flushTimer) clearTimeout(flushTimer)
      if (retryTimer) clearTimeout(retryTimer)
      if (saveTimer) clearTimeout(saveTimer)
      if (dirty) persist()
      restore()
      if (observer) observer.disconnect()
    }
  }, [lang])

  return null
}
