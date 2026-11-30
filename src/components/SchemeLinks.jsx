import Link from 'next/link'
import { ArrowRight, Landmark } from 'lucide-react'
import { guides } from '@/lib/guideData'

export default function SchemeLinks() {
  return (
    <section id="schemes" className="scroll-mt-24 bg-neutral-50 py-24 dark:bg-neutral-950 sm:py-32">
      <div className="section-shell">
        <div className="mx-auto max-w-3xl text-center">
          <span className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.22em] text-neutral-500">
            <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-neutral-950 dark:bg-white" />
            Welfare Guides
          </span>
          <h2 className="text-balance mt-5 text-4xl font-bold leading-tight tracking-tightest sm:text-5xl">
            Understand your rights, scheme by scheme
          </h2>
          <p className="text-balance mx-auto mt-5 max-w-xl text-base leading-relaxed text-neutral-500 dark:text-neutral-400 sm:text-lg">
            Step-by-step guides to India&apos;s biggest welfare schemes — eligibility, how to apply, and
            what to do when a benefit is delayed or denied.
          </p>
        </div>

        <div className="mt-14 grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
          {guides.map((g) => (
            <Link
              key={g.slug}
              href={`/scheme/${g.slug}`}
              className="group rounded-3xl border border-neutral-100 bg-white p-6 shadow-card transition-all duration-300 hover:-translate-y-1 hover:border-neutral-300 hover:shadow-card-hover dark:border-white/10 dark:bg-neutral-900 dark:hover:border-white/30"
            >
              <div className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-neutral-950 text-white">
                <Landmark size={20} strokeWidth={1.75} />
              </div>
              <h3 className="mt-4 text-lg font-semibold tracking-tight group-hover:underline">
                {g.name}
              </h3>
              <p className="mt-1 text-sm leading-relaxed text-neutral-500 dark:text-neutral-400">
                {g.intro.slice(0, 120)}…
              </p>
              <p className="mt-4 inline-flex items-center gap-1.5 text-[13px] font-semibold">
                Read the guide
                <ArrowRight size={14} className="transition-transform duration-300 group-hover:translate-x-1" />
              </p>
            </Link>
          ))}
        </div>
      </div>
    </section>
  )
}