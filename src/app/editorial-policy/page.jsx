import Link from 'next/link'
import { SITE_URL } from '@/lib/siteUrl'

export const metadata = {
  title: 'Editorial Policy',
  description:
    'How Sabka Adhikar researches, writes, reviews and corrects its welfare scheme guides: sources used, update cadence, independence and how to report an error.',
  alternates: { canonical: `${SITE_URL}/editorial-policy` },
  openGraph: {
    title: 'Editorial Policy | Sabka Adhikar',
    description:
      'Sources, review process, update cadence and corrections policy for Sabka Adhikar welfare scheme guides.',
    url: `${SITE_URL}/editorial-policy`,
    type: 'website',
  },
}

const SECTIONS = [
  {
    h: 'What we publish',
    p: 'Sabka Adhikar publishes plain-language guides to Indian welfare schemes: who qualifies, which documents are needed, how to apply, and what to do when a payment or application goes wrong. We also publish process guides for grievances, Aadhaar offline e-KYC and citizen communities. We do not publish scheme news, speculation about budget announcements, or anything we cannot trace to an official source.',
  },
  {
    h: 'Where the facts come from',
    p: 'Every eligibility rule, benefit amount and deadline is checked against the administering authority, not against other blogs. Depending on the scheme this means the PM-KISAN portal, the National Health Authority, the Department of Food and Public Distribution, the National Social Assistance Programme, UIDAI, or the relevant state department. Where a state runs its own variant, we say so and link the state portal rather than generalising from the central rule.',
  },
  {
    h: 'Who writes and reviews',
    p: 'Guides are drafted by the Sabka Adhikar team and reviewed by a second team member before publishing. Drafting may use AI assistance for structure and language, but every factual claim is checked by a person against the official source. The three people accountable for the content are Dhairyash Singh, Pranay Agarwal and Avyan Tejas.',
  },
  {
    h: 'How often we update',
    p: 'Scheme rules change with each budget cycle and each state notification. Guides are re-checked at least once a quarter, and immediately when a scheme’s rules, benefit amount or application process changes. Every guide shows the date it was last reviewed, so you can judge how current it is before relying on it.',
  },
  {
    h: 'Corrections',
    p: 'If something is wrong, we want to fix it quickly. Send the page address, the sentence you believe is incorrect, and a link to the official source through the feedback form. Confirmed factual errors are corrected on the page and the review date is updated. We do not silently rewrite a page to hide an error.',
  },
  {
    h: 'Independence and funding',
    p: 'Sabka Adhikar is an independent citizen platform. It is not a government body, is not affiliated with any political party, and does not accept payment for placing a scheme, a guide or a link. Where the platform earns revenue in future, it will be disclosed on this page before it appears on the site.',
  },
  {
    h: 'Not legal or official advice',
    p: 'Our guides explain how a scheme generally works. They are not a substitute for the official notification, and they cannot guarantee an outcome on an individual application. The decision on eligibility always rests with the administering department.',
  },
]

export default function EditorialPolicyPage() {
  return (
    <main className="min-h-screen bg-white pt-24 pb-20 dark:bg-neutral-950">
      <div className="mx-auto max-w-3xl px-4 sm:px-6">
        <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-neutral-500">
          Trust &amp; transparency
        </p>
        <h1 className="mt-3 text-balance text-3xl font-bold tracking-tight sm:text-5xl">
          Editorial policy
        </h1>
        <p className="mt-4 text-lg text-neutral-600 dark:text-neutral-300">
          How we research, write, review and correct the welfare guides on this site.
        </p>

        <div className="mt-10 space-y-8">
          {SECTIONS.map((s) => (
            <section key={s.h}>
              <h2 className="text-xl font-bold">{s.h}</h2>
              <p className="mt-2 text-[15px] leading-relaxed text-neutral-600 dark:text-neutral-300">
                {s.p}
              </p>
            </section>
          ))}
        </div>

        <div className="mt-12 rounded-2xl border border-neutral-200 p-6 dark:border-white/10">
          <h2 className="text-lg font-bold">Found an error?</h2>
          <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-300">
            Tell us the page and the official source, and we will correct it.
          </p>
          <Link
            href="/feedback"
            className="mt-4 inline-flex items-center rounded-full bg-neutral-950 px-5 py-2.5 text-sm font-semibold text-white dark:bg-white dark:text-neutral-950"
          >
            Report an error
          </Link>
        </div>

        <p className="mt-8 text-xs text-neutral-500">
          Related: <Link href="/about" className="underline">About Sabka Adhikar</Link> ·{' '}
          <Link href="/privacy" className="underline">Privacy</Link> ·{' '}
          <Link href="/terms" className="underline">Terms</Link>
        </p>
      </div>
    </main>
  )
}
