'use client'

import Link from 'next/link'
import { motion } from 'framer-motion'
import {
  ArrowRight,
  Database,
  Fingerprint,
  ShieldCheck,
  TrendingUp,
  Sparkles,
} from 'lucide-react'
import { EASE } from '@/lib/motion'
import { useUi } from '@/lib/ui'

const chips = [
  {
    icon: Database,
    title: 'Live database',
    caption: 'Citizen records, persistently stored',
    bars: [40, 70, 55, 90, 65, 100, 80],
  },
  {
    icon: ShieldCheck,
    title: 'Multilingual moderation',
    caption: 'Slur detection across scripts',
    stat: '50',
    label: 'languages supported',
  },
  {
    icon: TrendingUp,
    title: 'Harmful content caught',
    caption: 'Patterns blocked before posting',
    stat: '150+',
    label: 'patterns detected',
  },
]

export default function Hero() {
  const { u, lang } = useUi()
  const isLatin = lang === 'en'
  return (
    <section
      id="top"
      className="relative overflow-hidden pt-24 pb-16 sm:pt-32 sm:pb-20 bg-white dark:bg-neutral-950"
    >
      {/* Cinematic background */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -top-40 left-1/2 h-[640px] w-[980px] -translate-x-1/2 rounded-full bg-gradient-to-br from-neutral-200/70 via-white to-white blur-3xl dark:from-white/5" />
        <div className="absolute right-[-12%] top-16 h-[420px] w-[420px] rounded-full bg-gradient-to-br from-neutral-100 to-transparent blur-3xl dark:from-white/5" />
        <div className="absolute left-[-8%] bottom-0 h-[360px] w-[360px] rounded-full bg-gradient-to-tr from-neutral-100 to-transparent blur-3xl dark:from-white/5" />
      </div>

      <div className="section-shell">
        <div className="grid items-center gap-14 lg:grid-cols-[1.05fr_0.95fr] lg:gap-20">
          {/* Copy column */}
          <div className="max-w-2xl">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease: EASE }}
              style={{ opacity: 1, transform: 'none' }}
            >
              <span className="inline-flex items-center gap-2 rounded-full border border-neutral-200 bg-white/70 px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.22em] text-neutral-600 backdrop-blur dark:border-white/10 dark:bg-white/5 dark:text-neutral-300">
                <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-neutral-950 dark:bg-white" />
                {u('heroBadge')}
              </span>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, ease: EASE, delay: 0.08 }}
              style={{ opacity: 1, transform: 'none' }}
              className="text-balance mt-6 text-4xl font-bold leading-[1.02] tracking-tightest sm:text-5xl lg:text-6xl xl:text-7xl"
            >
              {u('heroTitle1')}
              <br />
              <span className={isLatin ? 'bg-gradient-to-r from-neutral-950 via-neutral-600 to-neutral-400 bg-clip-text text-transparent dark:from-white dark:via-neutral-300 dark:to-neutral-500' : 'text-neutral-900 dark:text-neutral-100'}>
                {u('heroTitle2')}
              </span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, ease: EASE, delay: 0.18 }}
              style={{ opacity: 1, transform: 'none' }}
              className="mt-6 max-w-xl text-base leading-relaxed text-neutral-600 dark:text-neutral-300 sm:text-lg"
            >
              {u('heroSubtitle')}
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, ease: EASE, delay: 0.28 }}
              style={{ opacity: 1, transform: 'none' }}
              className="mt-9 flex flex-col items-start gap-3 sm:flex-row sm:items-center"
            >
              <motion.div whileHover={{ y: -2 }} whileTap={{ scale: 0.97 }}>
                <Link
                  href="/login"
                  className="group inline-flex items-center gap-2.5 rounded-full bg-neutral-950 px-7 py-3.5 text-[15px] font-semibold text-white shadow-[0_14px_40px_rgba(0,0,0,0.22)] transition-all duration-300 hover:bg-neutral-800 hover:shadow-[0_18px_50px_rgba(0,0,0,0.3)] dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200"
                >
                  {u('heroCta')}
                  <ArrowRight
                    size={17}
                    aria-hidden="true"
                    className="transition-transform duration-300 group-hover:translate-x-1"
                  />
                </Link>
              </motion.div>
              <Link
                href="#features"
                className="group inline-flex items-center gap-2 rounded-full px-5 py-3.5 text-[15px] font-medium text-neutral-700 transition-colors hover:text-neutral-950 dark:text-neutral-300 dark:hover:text-white"
              >
                <Sparkles size={16} aria-hidden="true" className="text-neutral-400" />
                Explore features
                <ArrowRight size={15} aria-hidden="true" className="transition-transform duration-300 group-hover:translate-x-0.5" />
              </Link>
            </motion.div>
          </div>

          {/* Visual column: floating glass chips + mini dashboard */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 24 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 1, ease: EASE, delay: 0.35 }}
            style={{ opacity: 1, transform: 'none' }}
            className="relative"
          >
            <div className="relative mx-auto max-w-md">
              {/* Back card */}
              <div
                aria-hidden="true"
                className="absolute -left-6 -top-6 h-full w-full rounded-[2.5rem] border border-neutral-200/70 bg-neutral-50/80 backdrop-blur dark:border-white/5 dark:bg-white/5"
              />
              {/* Main dashboard card */}
              <div className="relative rounded-[2.5rem] border border-neutral-200 bg-white p-6 shadow-[0_30px_80px_rgba(0,0,0,0.12)] dark:border-white/10 dark:bg-neutral-900 sm:p-8">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                    <span className="text-xs font-medium text-neutral-500">Live · Adhikar Setu</span>
                  </div>
                  <span className="rounded-full bg-neutral-100 px-2.5 py-1 text-[11px] font-semibold text-neutral-600 dark:bg-white/10 dark:text-neutral-300">
                    {u('heroTitle1')}
                  </span>
                </div>
                <div className="mt-6 grid grid-cols-2 gap-3">
                  {chips.map((chip, i) => (
                    <motion.div
                      key={chip.title}
                      whileHover={{ y: -4, scale: 1.02 }}
                      transition={{ duration: 0.3, ease: EASE }}
                      className={`rounded-2xl border border-neutral-100 bg-neutral-50 p-4 dark:border-white/10 dark:bg-white/5 ${i === 0 ? 'col-span-2' : ''}`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-neutral-950 text-white dark:bg-white dark:text-neutral-950">
                          <chip.icon size={17} strokeWidth={1.75} />
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-[13px] font-semibold tracking-tight text-neutral-900 dark:text-white">
                            {chip.title}
                          </p>
                          <p className="truncate text-[11px] text-neutral-500">{chip.caption}</p>
                        </div>
                      </div>
                      {chip.bars ? (
                        <div className="mt-4 flex h-8 items-end gap-1" aria-hidden="true">
                          {chip.bars.map((h, idx) => (
                            <div
                              key={idx}
                              style={{ height: `${h}%` }}
                              className={`w-full rounded-full ${idx === 5 ? 'bg-neutral-950 dark:bg-white' : 'bg-neutral-950/15 dark:bg-white/15'}`}
                            />
                          ))}
                        </div>
                      ) : (
                        <p className="mt-3 text-2xl font-bold tracking-tight text-neutral-950 dark:text-white">
                          {chip.stat}
                          <span className="ml-1 text-[11px] font-normal text-neutral-400">{chip.label}</span>
                        </p>
                      )}
                    </motion.div>
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  )
}
