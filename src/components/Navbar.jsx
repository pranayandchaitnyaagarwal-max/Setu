'use client'

import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import { Moon, Sun, Menu, PanelLeftOpen, X } from 'lucide-react'
import { useTheme } from '@/lib/theme'
import { useUi } from '@/lib/ui'
import { useRt } from '@/lib/rt'
import LanguageSwitcher from '@/components/LanguageSwitcher'

const links = [
  { labelKey: 'navFeatures', href: '/#features' },
  { labelKey: 'navOversight', href: '/#oversight' },
  { labelKey: 'navCommunities', href: '/communities' },
  { label: 'About', href: '/about' },
]

// Desktop labels are longer in some languages (Malayalam, for example). If
// the full row would not fit in the available width, fall back to the compact
// header + menu instead of letting controls collide or slide off-screen.
const DESKTOP_MIN = 1024

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [compact, setCompact] = useState(false)
  const navRef = useRef(null)
  const desktopRef = useRef(null)
  const { theme, toggleTheme } = useTheme()
  const { u, lang } = useUi()
  const tr = useRt()
  const pathname = usePathname()

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') setMenuOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  useLayoutEffect(() => {
    const check = () => {
      const nav = navRef.current
      const desktop = desktopRef.current
      if (!nav || !desktop) return
      if (window.innerWidth < DESKTOP_MIN) {
        setCompact(false)
        return
      }
      // The desktop row always spans the nav's content box. When compact it is
      // hidden and absolutely positioned, so scrollWidth still reports how
      // wide it would need to be.
      const needed = desktop.scrollWidth
      const available = desktop.clientWidth
      setCompact(needed > available + 1)
    }
    check()
    const frame = requestAnimationFrame(check)
    const ro = new ResizeObserver(check)
    if (navRef.current) ro.observe(navRef.current)
    const mo = new MutationObserver(check)
    if (desktopRef.current) {
      mo.observe(desktopRef.current, { childList: true, subtree: true, characterData: true })
    }
    window.addEventListener('resize', check)
    if (document.fonts?.ready) document.fonts.ready.then(check).catch(() => {})
    return () => {
      cancelAnimationFrame(frame)
      ro.disconnect()
      mo.disconnect()
      window.removeEventListener('resize', check)
    }
  }, [lang])

  // Close the compact menu when the layout switches back to the full row.
  useEffect(() => {
    if (!compact && window.innerWidth >= DESKTOP_MIN) setMenuOpen(false)
  }, [compact])

  const iconButton =
    'flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-neutral-700 transition-colors hover:bg-neutral-950/[0.06] dark:text-neutral-200 dark:hover:bg-white/10 lg:h-9 lg:w-9'
  const iconButtonCompact =
    'flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-neutral-700 transition-colors hover:bg-neutral-950/[0.06] dark:text-neutral-200 dark:hover:bg-white/10'

  return (
    <motion.header
      initial={{ y: -72, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.7, ease: [0.21, 0.47, 0.32, 0.98] }}
      className={`fixed inset-x-0 top-0 z-50 transition-all duration-500 ${
        scrolled
          ? 'bg-white/70 backdrop-blur-xl border-b border-black/5 shadow-[0_4px_30px_rgba(0,0,0,0.04)] dark:bg-neutral-950/70 dark:border-white/10'
          : 'bg-white/0 backdrop-blur-md border-b border-transparent'
      }`}
    >
      <nav
        ref={navRef}
        className="relative mx-auto flex h-16 max-w-[1400px] items-center justify-between px-6"
      >
        {/* Full desktop row. Kept in the DOM (hidden when compact) so its
            natural width can always be measured. */}
        <div
          ref={desktopRef}
          aria-hidden={compact || undefined}
          className={`hidden items-center justify-between gap-4 lg:flex ${
            compact ? 'pointer-events-none invisible absolute inset-x-6' : 'w-full'
          }`}
        >
          <div className="flex shrink-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => window.dispatchEvent(new Event('open-dashboard-menu'))}
              aria-label="Open dashboard menu"
              className={iconButton}
            >
              <PanelLeftOpen size={20} aria-hidden="true" />
            </button>
            <Link
              href="/"
              aria-label={tr('Sabka Adhikar') + ' home'}
              className="flex shrink-0 items-center gap-2.5 whitespace-nowrap"
              onClick={() => setMenuOpen(false)}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/logo.webp" alt={tr('Sabka Adhikar')} width={96} height={120} className="h-12 w-auto shrink-0" />
              <span className="text-[17px] font-semibold tracking-tight">{tr('Sabka Adhikar')}</span>
            </Link>
          </div>

          <ul className="flex shrink-0 items-center gap-1 whitespace-nowrap">
            {links.map((item) => (
              <li key={item.href} className="shrink-0">
                <a
                  href={item.href}
                  className="block whitespace-nowrap rounded-full px-3 py-2 text-sm font-medium text-neutral-600 transition-colors duration-300 hover:bg-neutral-950/[0.04] hover:text-neutral-950 dark:text-neutral-300 dark:hover:bg-white/10 dark:hover:text-white"
                >
                  {item.label ?? u(item.labelKey)}
                </a>
              </li>
            ))}
          </ul>

          <div className="flex shrink-0 items-center gap-1.5">
            <LanguageSwitcher />
            <button type="button" onClick={toggleTheme} aria-label="Toggle dark mode" className={iconButton}>
              {theme === 'dark' ? <Sun size={18} aria-hidden="true" /> : <Moon size={18} aria-hidden="true" />}
            </button>
            <Link
              href="/login?mode=signup"
              className="inline-flex shrink-0 items-center whitespace-nowrap rounded-full border border-neutral-300 px-3.5 py-2 text-sm font-medium text-neutral-700 transition-colors hover:bg-neutral-950/[0.04] dark:border-white/15 dark:text-neutral-200 dark:hover:bg-white/10"
            >
              {u('navSignUp')}
            </Link>
            <Link
              href="/login"
              className="inline-flex shrink-0 items-center whitespace-nowrap rounded-full bg-neutral-950 px-4 py-2 text-sm font-medium text-white transition-all duration-300 hover:bg-neutral-800 hover:shadow-[0_8px_24px_rgba(0,0,0,0.2)] dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200"
            >
              {u('navSignIn')}
            </Link>
          </div>
        </div>

        {/* Compact header: always below lg, and at lg+ when the translated
            desktop row does not fit. */}
        <div className={`flex w-full items-center justify-between gap-4 ${compact ? '' : 'lg:hidden'}`}>
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => window.dispatchEvent(new Event('open-dashboard-menu'))}
              aria-label="Open dashboard menu"
              className={iconButtonCompact}
            >
              <PanelLeftOpen size={20} aria-hidden="true" />
            </button>
            <Link
              href="/"
              aria-label={tr('Sabka Adhikar') + ' home'}
              className="flex min-w-0 items-center gap-2.5"
              onClick={() => setMenuOpen(false)}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/logo.webp" alt={tr('Sabka Adhikar')} width={96} height={120} className="h-12 w-auto shrink-0" />
              <span className="truncate text-[17px] font-semibold tracking-tight">{tr('Sabka Adhikar')}</span>
            </Link>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle dark mode"
              className={iconButtonCompact}
            >
              {theme === 'dark' ? <Sun size={18} aria-hidden="true" /> : <Moon size={18} aria-hidden="true" />}
            </button>
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              aria-expanded={menuOpen}
              className={iconButtonCompact}
            >
              {menuOpen ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
            </button>
          </div>
        </div>
      </nav>

      <AnimatePresence>
        {menuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.22, ease: 'easeInOut' }}
            className={`max-h-[calc(100dvh-4rem)] overflow-y-auto overscroll-contain border-t border-black/5 bg-white/95 backdrop-blur-xl dark:border-white/10 dark:bg-neutral-950/95 ${
              compact ? '' : 'lg:hidden'
            }`}
          >
            <div className="mx-auto flex max-w-content flex-col gap-1 px-6 py-4">
              {links.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setMenuOpen(false)}
                  className="rounded-xl px-4 py-3 text-sm font-medium text-neutral-700 transition-colors hover:bg-neutral-950/[0.04] dark:text-neutral-200 dark:hover:bg-white/10"
                >
                  {item.label ?? u(item.labelKey)}
                </a>
              ))}
              <div className="my-2 h-px bg-black/5 dark:bg-white/10" />
              <div className="px-4 py-1">
                <LanguageSwitcher inline />
              </div>
              <Link
                href="/login?mode=signup"
                onClick={() => setMenuOpen(false)}
                className="mt-1 rounded-full border border-neutral-300 px-5 py-3 text-center text-sm font-medium text-neutral-700 transition-colors hover:bg-neutral-950/[0.04] dark:border-white/15 dark:text-neutral-200 dark:hover:bg-white/10"
              >
                {u('navSignUp')}
              </Link>
              <Link
                href="/login"
                onClick={() => setMenuOpen(false)}
                className="mt-1 rounded-full bg-neutral-950 px-5 py-3 text-center text-sm font-medium text-white transition-colors hover:bg-neutral-800 dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200"
              >
                {u('navSignIn')}
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.header>
  )
}
