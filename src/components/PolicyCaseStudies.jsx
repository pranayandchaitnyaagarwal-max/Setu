'use client'

import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import {
  Scale,
  Fingerprint,
  ShieldCheck,
  Bot,
  MapPin,
} from 'lucide-react'
import { fadeUp, stagger, EASE } from '@/lib/motion'
import { useUi } from '@/lib/ui'
import { _en } from '@/lib/_t_en'

const cases = [
  {
    n: '01',
    icon: Scale,
    badgeKey: 'caseBadge1',
    titleKey: 'caseTitle1',
    issueKey: 'caseIssue1',
    impactKey: 'caseImpact1',
    problemKey: 'caseProblem1',
    solutionKey: 'caseSolution1',
  },
  {
    n: '02',
    icon: Fingerprint,
    badgeKey: 'caseBadge2',
    titleKey: 'caseTitle2',
    issueKey: 'caseIssue2',
    impactKey: 'caseImpact2',
    problemKey: 'caseProblem2',
    solutionKey: 'caseSolution2',
  },
  {
    n: '03',
    icon: ShieldCheck,
    badgeKey: 'caseBadge3',
    titleKey: 'caseTitle3',
    issueKey: 'caseIssue3',
    impactKey: 'caseImpact3',
    problemKey: 'caseProblem3',
    solutionKey: 'caseSolution3',
  },
  {
    n: '04',
    icon: Bot,
    badgeKey: 'caseBadge4',
    titleKey: 'caseTitle4',
    issueKey: 'caseIssue4',
    impactKey: 'caseImpact4',
    problemKey: 'caseProblem4',
    solutionKey: 'caseSolution4',
  },
  {
    n: '05',
    icon: MapPin,
    badgeKey: 'caseBadge5',
    titleKey: 'caseTitle5',
    issueKey: 'caseIssue5',
    impactKey: 'caseImpact5',
    problemKey: 'caseProblem5',
    solutionKey: 'caseSolution5',
  },
]

const CASE_KEYS = [
  'caseStudiesBadge',
  'caseStudiesTitle',
  'caseStudiesSubtitle',
  'caseImpactLabel',
  'caseProblemLabel',
  'caseSolutionLabel',
  'caseBadge1', 'caseTitle1', 'caseIssue1', 'caseImpact1', 'caseProblem1', 'caseSolution1',
  'caseBadge2', 'caseTitle2', 'caseIssue2', 'caseImpact2', 'caseProblem2', 'caseSolution2',
  'caseBadge3', 'caseTitle3', 'caseIssue3', 'caseImpact3', 'caseProblem3', 'caseSolution3',
  'caseBadge4', 'caseTitle4', 'caseIssue4', 'caseImpact4', 'caseProblem4', 'caseSolution4',
  'caseBadge5', 'caseTitle5', 'caseIssue5', 'caseImpact5', 'caseProblem5', 'caseSolution5',
]

export default function PolicyCaseStudies() {
  const { u, lang } = useUi()
  const [extra, setExtra] = useState({})

  useEffect(() => {
    if (lang === 'en') {
      setExtra({})
      return
    }
    let active = true
    const cacheKey = `setu-case-${lang}`
    try {
      const cached = localStorage.getItem(cacheKey)
      if (cached) {
        setExtra(JSON.parse(cached))
        return
      }
    } catch {}

    const sources = CASE_KEYS.map((k) => _en[k] || '')
    fetch('/api/translate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ texts: sources, tgt: lang }),
    })
      .then((r) => r.json())
      .then((d) => {
        if (!active || !Array.isArray(d.translations)) return
        const map = {}
        CASE_KEYS.forEach((k, i) => {
          map[k] = d.translations[i] || _en[k] || ''
        })
        setExtra(map)
        try {
          localStorage.setItem(cacheKey, JSON.stringify(map))
        } catch {}
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [lang])

  const tr = (key) => extra[key] || u(key)

  return (
    <section
      id="case-studies"
      className="scroll-mt-24 bg-white py-24 dark:bg-neutral-950 sm:py-32"
    >
      <div className="section-shell">
        <motion.div
          variants={stagger}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, amount: 0.3 }}
          className="mx-auto max-w-3xl text-center"
        >
          <motion.div variants={fadeUp}>
              <span className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.22em] text-neutral-400">
                <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-neutral-950 dark:bg-white" />
                {tr('caseStudiesBadge')}
              </span>
            </motion.div>
            <motion.h2
              variants={fadeUp}
              className="text-balance mt-5 text-4xl font-bold leading-tight tracking-tightest sm:text-5xl lg:text-6xl dark:text-white"
            >
              {tr('caseStudiesTitle')}
            </motion.h2>
            <motion.p
              variants={fadeUp}
              className="text-balance mx-auto mt-5 max-w-xl text-base leading-relaxed text-neutral-500 sm:text-lg dark:text-neutral-400"
            >
              {tr('caseStudiesSubtitle')}
            </motion.p>
        </motion.div>

        <div className="mt-14 grid grid-cols-1 gap-5 lg:grid-cols-2">
          {cases.map((c, i) => {
            const Icon = c.icon
            return (
              <motion.article
                key={c.n}
                variants={fadeUp}
                initial="hidden"
                whileInView="show"
                viewport={{ once: true, amount: 0.2 }}
                className="relative flex flex-col rounded-[2rem] border border-neutral-100 bg-neutral-50 p-8 shadow-card dark:border-white/10 dark:bg-white/5 sm:p-10"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-neutral-950 text-white dark:bg-white dark:text-neutral-950">
                    <Icon size={20} strokeWidth={1.75} aria-hidden="true" />
                  </div>
                  <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-neutral-400">
                    {tr(c.badgeKey)}
                  </span>
                  <span className="ml-auto font-mono text-sm font-semibold text-neutral-300 dark:text-neutral-600">
                    {c.n}
                  </span>
                </div>

                <h3 className="mt-5 text-2xl font-bold tracking-tight sm:text-3xl dark:text-white">
                  {tr(c.titleKey)}
                </h3>
                <p className="mt-3 text-[15px] leading-relaxed text-neutral-600 dark:text-neutral-300">
                  {tr(c.issueKey)}
                </p>
                <p className="mt-3 text-[15px] leading-relaxed text-neutral-600 dark:text-neutral-300">
                  <span className="font-semibold text-neutral-900 dark:text-white">{tr('caseImpactLabel')}</span>
                  {tr(c.impactKey)}
                </p>

                <dl className="mt-5 space-y-3 border-t border-neutral-100 pt-5 dark:border-white/10">
                  <div className="flex gap-3">
                    <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-red-500/10 text-[11px] font-bold text-red-600">!</span>
                    <div>
                      <dt className="text-[11px] font-semibold uppercase tracking-[0.14em] text-red-600/80 dark:text-red-400/80">{tr('caseProblemLabel')}</dt>
                      <dd className="text-sm leading-relaxed text-neutral-600 dark:text-neutral-300">{tr(c.problemKey)}</dd>
                    </div>
                  </div>
                  <div className="flex gap-3">
                    <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-green-500/10 text-[11px] font-bold text-green-600">✓</span>
                    <div>
                      <dt className="text-[11px] font-semibold uppercase tracking-[0.14em] text-green-600/80 dark:text-green-400/80">{tr('caseSolutionLabel')}</dt>
                      <dd className="text-sm leading-relaxed text-neutral-600 dark:text-neutral-300">{tr(c.solutionKey)}</dd>
                    </div>
                  </div>
                </dl>
              </motion.article>
            )
          })}
        </div>
      </div>
    </section>
  )
}
