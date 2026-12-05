'use client'

import Link from 'next/link'
import { motion } from 'framer-motion'
import { ArrowRight, Landmark, Languages, MapPin } from 'lucide-react'
import { EASE } from '@/lib/motion'
import { useUi } from '@/lib/ui'
import { SITE_STATS } from '@/lib/siteStats'
import PlanetBackground from '@/components/PlanetBackground'

// Every figure below is read from the shipped data (scheme guides, language
// list, state list) rather than typed in, so the hero can never drift from the
// product or overstate what exists.
const chips = [
  {
    icon: Landmark,
    title: 'Welfare scheme guides',
    caption: 'Eligibility, documents, how to apply',
    stat: String(SITE_STATS.schemes),
    label: 'schemes covered end to end',
  },
  {
    icon: Languages,
    title: 'Indian languages',
    caption: 'Text and voice input',
    stat: String(SITE_STATS.languages),
    label: 'languages live in the app',
  },
  {
    icon: MapPin,
    title: 'States and UTs',
    caption: 'District-level coverage',
    stat: String(SITE_STATS.states),
    label: 'states and union territories',
  },
]

export default function Hero() {
  const { u } = useUi()
  return (
    <section
      id="top"
      className="relative isolate overflow-hidden pt-32 pb-20 sm:pt-40 sm:pb-24 bg-white dark:bg-neutral-950"
    >
      {/* Earth horizon. Daytime in light mode, city lights at night. */}
      <div className="absolute inset-0 z-0">
        <PlanetBackground fixed={false} />
      </div>

      {/* Readability scrims, theme-aware */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[1] dark:hidden"
        style={{
          background:
            'radial-gradient(40% 38% at 40% 43%, rgba(255,255,255,0.93) 0%, rgba(255,255,255,0.87) 46%, rgba(255,255,255,0.52) 68%, rgba(255,255,255,0.14) 86%, rgba(255,255,255,0) 100%), linear-gradient(90deg, rgba(255,255,255,0.92) 0%, rgba(255,255,255,0.8) 26%, rgba(255,255,255,0.32) 50%, rgba(255,255,255,0.04) 70%, rgba(255,255,255,0) 86%), linear-gradient(180deg, rgba(255,255,255,0.98) 0%, rgba(255,255,255,0.5) 13%, rgba(255,255,255,0) 28%)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[1] hidden dark:block"
        style={{
          background:
            'radial-gradient(40% 36% at 40% 43%, rgba(10,10,10,0.97) 0%, rgba(10,10,10,0.94) 46%, rgba(10,10,10,0.7) 68%, rgba(10,10,10,0.3) 86%, rgba(10,10,10,0) 100%), linear-gradient(90deg, rgba(10,10,10,0.96) 0%, rgba(10,10,10,0.86) 26%, rgba(10,10,10,0.36) 50%, rgba(10,10,10,0.05) 70%, rgba(10,10,10,0) 86%), linear-gradient(180deg, rgba(10,10,10,0.98) 0%, rgba(10,10,10,0.5) 13%, rgba(10,10,10,0) 28%)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-[1] h-32 bg-gradient-to-b from-white to-transparent dark:from-neutral-950"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-[1] h-28 bg-gradient-to-t from-white to-transparent dark:from-neutral-950"
      />

      <div className="section-shell relative z-10">
        <div className="mx-auto max-w-4xl text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: EASE }}
            style={{ opacity: 1, transform: 'none' }}
          >
            <span className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.22em] text-neutral-500 dark:text-neutral-400">
              <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-neutral-950 dark:bg-white" />
              {u('heroBadge')}
            </span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: EASE, delay: 0.1 }}
            style={{ opacity: 1, transform: 'none' }}
            className="text-balance mt-6 text-5xl font-bold leading-[1.02] tracking-tightest sm:text-6xl lg:text-8xl"
          >
            <span>{u('heroTitle1')}</span>{' '}
            <br />
            <span className="bg-gradient-to-r from-neutral-950 via-neutral-700 to-neutral-500 bg-clip-text text-transparent dark:from-white dark:via-neutral-300 dark:to-neutral-500">
              {u('heroTitle2')}
            </span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: EASE, delay: 0.2 }}
            style={{ opacity: 1, transform: 'none' }}
            className="text-balance mx-auto mt-7 max-w-2xl text-lg font-normal leading-relaxed text-neutral-600 dark:text-neutral-300 sm:text-xl"
          >
            {u('heroSubtitle')}
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: EASE, delay: 0.32 }}
            style={{ opacity: 1, transform: 'none' }}
            className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row"
          >
            <motion.div whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.97 }}>
              <Link
                href="/login"
                className="group inline-flex items-center gap-2.5 rounded-full bg-neutral-950 px-8 py-4 text-[15px] font-semibold text-white shadow-[0_12px_40px_rgba(0,0,0,0.28)] transition-colors duration-300 hover:bg-neutral-800 dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200"
              >
                {u('heroCta')}
                <ArrowRight
                  size={18}
                  aria-hidden="true"
                  className="transition-transform duration-300 group-hover:translate-x-1"
                />
              </Link>
            </motion.div>
          </motion.div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 48 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, ease: EASE, delay: 0.5 }}
          style={{ opacity: 1, transform: 'none' }}
          className="mx-auto mt-20 grid max-w-4xl grid-cols-1 gap-4 sm:grid-cols-3 sm:gap-5"
        >
          {chips.map((chip, i) => (
            <motion.div
              key={chip.title}
              animate={{ y: [0, i === 1 ? -10 : -6, 0] }}
              transition={{
                duration: 6,
                repeat: Infinity,
                ease: 'easeInOut',
                delay: i * 0.8,
              }}
              whileHover={{ scale: 1.03 }}
              className="glass rounded-3xl p-6 shadow-card"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-neutral-950 text-white">
                <chip.icon size={20} strokeWidth={1.75} />
              </div>
              <h3 className="mt-5 text-[15px] font-semibold tracking-tight text-neutral-950">
                {chip.title}
              </h3>
              <p className="mt-1 text-sm text-neutral-500">{chip.caption}</p>

              {chip.bars ? (
                <div className="mt-5 flex h-10 items-end gap-1.5" aria-hidden="true">
                  {chip.bars.map((h, idx) => (
                    <div
                      key={idx}
                      style={{ height: `${h}%` }}
                      className={[
                        'w-full rounded-full',
                        idx === 5 ? 'bg-neutral-950' : 'bg-neutral-950/20',
                      ].join(' ')}
                    />
                  ))}
                </div>
              ) : (
                <p className="mt-5 text-3xl font-bold tracking-tight text-neutral-950">
                  {chip.stat}
                </p>
              )}
              {chip.label && (
                <p className="mt-0.5 text-xs text-neutral-400">{chip.label}</p>
              )}
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  )
}
