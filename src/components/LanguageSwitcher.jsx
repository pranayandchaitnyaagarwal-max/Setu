'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { Globe, Check, ChevronDown, Search } from 'lucide-react'
import { useLanguage, languageOptions } from '@/lib/language'

export default function LanguageSwitcher({ className = '', inline = false }) {
  const { lang, setLang } = useLanguage()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const ref = useRef(null)
  const inputRef = useRef(null)

  useEffect(() => {
    function onClick(e) {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false)
    }
    document.addEventListener('mousedown', onClick)
    return () => document.removeEventListener('mousedown', onClick)
  }, [])

  useEffect(() => {
    if (open) {
      setQuery('')
      // focus the search field once the menu is mounted
      const t = setTimeout(() => inputRef.current?.focus(), 0)
      return () => clearTimeout(t)
    }
  }, [open])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return languageOptions
    return languageOptions.filter((o) => o.label.toLowerCase().includes(q) || o.code.toLowerCase().includes(q))
  }, [query])

  const current = languageOptions.find((o) => o.code === lang)

  return (
    <div className={`relative ${className}`} ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label="Select language"
        className="flex h-9 max-w-full items-center gap-1.5 whitespace-nowrap rounded-full border border-neutral-200 px-3 text-xs font-medium text-neutral-700 transition-colors hover:bg-neutral-100 dark:border-white/15 dark:text-neutral-200 dark:hover:bg-white/10"
      >
        <Globe size={15} className="text-neutral-400" aria-hidden="true" />
        <span data-auto-translate-skip translate="no">{current ? current.label : 'English'}</span>
        <ChevronDown size={13} className="text-neutral-400" aria-hidden="true" />
      </button>
      {open && (
        <div
          className={
            inline
              ? 'relative z-50 mt-2 w-full overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-xl dark:border-white/10 dark:bg-neutral-900'
              : 'absolute right-0 z-50 mt-2 w-64 overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-xl dark:border-white/10 dark:bg-neutral-900'
          }
        >
          <div className="border-b border-neutral-100 p-2 dark:border-white/10">
            <label className="relative block">
              <Search size={14} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-neutral-400" aria-hidden="true" />
              <input
                ref={inputRef}
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search languages…"
                aria-label="Search languages"
                className="h-8 w-full rounded-xl bg-neutral-50 pl-8 pr-2 text-sm text-neutral-700 outline-none placeholder:text-neutral-400 focus:ring-2 focus:ring-neutral-900/10 dark:bg-white/5 dark:text-neutral-200"
              />
            </label>
          </div>
          <ul
            role="listbox"
            aria-label="Languages"
            className="max-h-72 overflow-auto p-1.5"
          >
            {filtered.length === 0 && (
              <li className="px-3 py-2 text-sm text-neutral-400">No match</li>
            )}
            {filtered.map((o) => (
              <li key={o.code} data-auto-translate-skip translate="no">
                <button
                  type="button"
                  role="option"
                  aria-selected={o.code === lang}
                  onClick={() => {
                    setLang(o.code)
                    setOpen(false)
                  }}
                  className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-sm transition-colors hover:bg-neutral-100 dark:hover:bg-white/10 ${o.code === lang ? 'font-semibold text-neutral-950 dark:text-white' : 'text-neutral-600 dark:text-neutral-300'}`}
                >
                  <span>{o.label}</span>
                  {o.code === lang && (
                    <Check size={15} className="text-neutral-950 dark:text-white" aria-hidden="true" />
                  )}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
