'use client'

import { motion } from 'framer-motion'
import { HeartHandshake, Languages, Lock, Send, Sparkles, MapPin } from 'lucide-react'
import { fadeUp, stagger } from '@/lib/motion'
import { useUi } from '@/lib/ui'

const reasons = [
  { icon: Lock, titleKey: 'whySecureTitle', descKey: 'whySecureDesc' },
  { icon: Languages, titleKey: 'whyLangTitle', descKey: 'whyLangDesc' },
  { icon: HeartHandshake, titleKey: 'whyFreeTitle', descKey: 'whyFreeDesc' },
  { icon: Sparkles, titleKey: 'whyAiTitle', descKey: 'whyAiDesc' },
  { icon: Send, titleKey: 'whyCommunityTitle', descKey: 'whyCommunityDesc' },
  { icon: MapPin, titleKey: 'whyIndiaTitle', descKey: 'whyIndiaDesc' },
]

const creators = ['Dhairyash Singh', 'Pranay Agarwal', 'Avyan Tejas']

export default function WhySetu() {
  const { u } = useUi()
  return (
    <section
      id="why"
      className="scroll-mt-24 relative overflow-hidden bg-white py-24 dark:bg-neutral-950 sm:py-32"
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="absolute -top-32 right-[-8%] h-[440px] w-[640px] rounded-full bg-gradient-to-br from-silver via-white to-white blur-3xl dark:from-neutral-800 dark:via-neutral-900 dark:to-neutral-950" />
      </div>

      <div className="section-shell relative">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-[minmax(0,520px)_1fr] lg:gap-16">
          {/* Logo showcase */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true, amount: 0.4 }}
            transition={{ duration: 0.8, ease: [0.21, 0.47, 0.32, 0.98] }}
            className="mx-auto flex flex-col items-center text-center lg:sticky lg:top-24"
          >
            <div className="rounded-[2.5rem] bg-neutral-50 p-8 shadow-card ring-1 ring-neutral-100 dark:bg-neutral-900 dark:ring-white/10 sm:p-12">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/logo.webp"
                alt="Sabka Adhikar logo — the bridge to rights"
                width={400}
                height={500}
                className="mx-auto h-64 w-auto object-contain drop-shadow-2xl sm:h-80 lg:h-96"
              />
            </div>
            <h3 className="mt-8 text-xl font-semibold tracking-tight">
              {u('whyTagline')}
            </h3>
            <p className="mt-2 text-sm text-neutral-500 dark:text-neutral-400">
              {u('whyTaglineSub')}
            </p>
          </motion.div>

          {/* Copy + reasons */}
          <div>
            <motion.div variants={stagger} initial="hidden" whileInView="show" viewport={{ once: true, amount: 0.3 }}>
              <motion.div variants={fadeUp}>
                <span className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.22em] text-neutral-500">
                  <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-neutral-950 dark:bg-white" />
                  {u('whyBadge')}
                </span>
              </motion.div>
              <motion.h2
                variants={fadeUp}
                className="text-balance mt-5 text-4xl font-bold leading-tight tracking-tightest sm:text-5xl lg:text-6xl"
              >
                {u('whyTitle')}
              </motion.h2>
              <motion.p
                variants={fadeUp}
                className="text-balance mt-5 max-w-xl text-base leading-relaxed text-neutral-500 dark:text-neutral-400 sm:text-lg"
              >
                {u('whySubtitle')}
              </motion.p>
            </motion.div>

            <motion.ul
              variants={stagger}
              initial="hidden"
              whileInView="show"
              viewport={{ once: true, amount: 0.2 }}
              className="mt-14 grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5"
            >
              {reasons.map((r) => (
                <motion.li
                  key={r.titleKey}
                  variants={fadeUp}
                  className="group rounded-3xl border border-neutral-100 bg-white p-6 shadow-card transition-shadow duration-500 hover:shadow-card-hover dark:border-white/10 dark:bg-neutral-900"
                >
                  <div className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-neutral-950 text-white">
                    <r.icon size={20} strokeWidth={1.75} />
                  </div>
                  <h4 className="mt-4 text-[15px] font-semibold tracking-tight">
                    {u(r.titleKey)}
                  </h4>
                  <p className="mt-1 text-sm leading-relaxed text-neutral-500 dark:text-neutral-400">
                    {u(r.descKey)}
                  </p>
                </motion.li>
              ))}
            </motion.ul>

            {/* Creators */}
            <motion.div
              variants={fadeUp}
              initial="hidden"
              whileInView="show"
              viewport={{ once: true, amount: 0.5 }}
              className="mt-10 rounded-3xl bg-neutral-50 px-6 py-5 ring-1 ring-neutral-100 dark:bg-neutral-900 dark:ring-white/10"
            >
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-neutral-400">
                {u('whyCreatedBy')}
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
                {creators.map((name, i) => (
                  <span key={name} className="flex items-center gap-3 text-[15px] font-semibold tracking-tight">
                    {name}
                    {i < creators.length - 1 && (
                      <span aria-hidden="true" className="h-1 w-1 rounded-full bg-neutral-300 dark:bg-neutral-600" />
                    )}
                  </span>
                ))}
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  )
}