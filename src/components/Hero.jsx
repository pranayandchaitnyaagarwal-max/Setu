'use client'

import Link from 'next/link'
import { motion } from 'framer-motion'
import { ArrowRight, Database, Fingerprint, ShieldCheck, TrendingUp } from 'lucide-react'
import { EASE } from '@/lib/motion'
import { useUi } from '@/lib/ui'
import PlanetBackground from '@/components/PlanetBackground'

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
      className="relative overflow-hidden pt-32 pb-20 sm:pt-40 sm:pb-24 dark"
      style={{ minHeight: '100vh' }}
    >
      <PlanetBackground fixed={false} />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10" style={{ background: 'radial-gradient(125% 62% at 50% -10%, rgba(4,6,15,.55) 0%, rgba(4,6,15,.15) 44%, transparent 68%)' }} />

      <div className="section-shell relative z-10">
        <div className="mx-auto max-w-4xl text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: EASE }}
            style={{ opacity: 1, transform: 'none' }}
          >
            <span className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.22em] text-neutral-300">
              <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-white" />
              {u('heroBadge')}
            </span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: EASE, delay: 0.1 }}
            style={{ opacity: 1, transform: 'none' }}
            className="text-balance mt-5 text-4xl font-bold leading-[1.05] tracking-tightest sm:text-6xl lg:text-7xl xl:text-8xl"
          >
            {u('heroTitle1')}
            <br />
            <span className={isLatin ? 'bg-gradient-to-r from-white via-neutral-300 to-neutral-500 bg-clip-text text-transparent' : 'text-neutral-100'}>
              {u('heroTitle2')}
            </span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: EASE, delay: 0.2 }}
            style={{ opacity: 1, transform: 'none' }}
            className="text-balance mx-auto mt-5 max-w-2xl text-lg font-normal leading-relaxed text-neutral-300 sm:text-xl"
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
                className="group inline-flex items-center gap-2.5 rounded-full bg-white px-8 py-4 text-[15px] font-semibold text-neutral-950 shadow-[0_12px_40px_rgba(0,0,0,0.28)] transition-colors duration-300 hover:bg-neutral-200"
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
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white text-neutral-950">
                <chip.icon size={20} strokeWidth={1.75} />
              </div>
              <h3 className="mt-5 text-[15px] font-semibold tracking-tight text-white">
                {chip.title}
              </h3>
              <p className="mt-1 text-sm text-neutral-300">{chip.caption}</p>

              {chip.bars ? (
                <div className="mt-5 flex h-10 items-end gap-1.5" aria-hidden="true">
                  {chip.bars.map((h, idx) => (
                    <div
                      key={idx}
                      style={{ height: `${h}%` }}
                      className={[
                        'w-full rounded-full',
                        idx === 5 ? 'bg-white' : 'bg-white/20',
                      ].join(' ')}
                    />
                  ))}
                </div>
              ) : (
                <p className="mt-5 text-3xl font-bold tracking-tight text-white">{chip.stat}</p>
              )}
              {chip.label && (
                <p className="mt-1 text-xs text-neutral-400">{chip.label}</p>
              )}
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  )
}
