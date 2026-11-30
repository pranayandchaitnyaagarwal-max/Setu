import Link from 'next/link'
import { ArrowRight, BadgeCheck, Landmark, ShieldCheck, Sparkles } from 'lucide-react'

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://sabka-adhikar.vercel.app'

export const metadata = {
  title: 'Government Welfare Schemes in India — Eligibility & How to Apply',
  description:
    'Learn about government welfare schemes in India — PM-KISAN, PM Awas Yojana, Ayushman Bharat, MGNREGA, PDS ration and more. Check how welfare benefits are delivered to citizens through Adhikar Setu.',
  keywords: [
    'government welfare schemes India', 'PM-KISAN', 'PM Awas Yojana eligibility',
    'Ayushman Bharat', 'MGNREGA', 'PDS ration card', 'direct benefit transfer',
    'welfare eligibility check India', 'government scheme apply online',
  ],
  openGraph: {
    title: 'Government Welfare Schemes in India — Eligibility & How to Apply',
    description:
      'PM-KISAN, PM Awas Yojana, Ayushman Bharat, MGNREGA, PDS ration and more — how they work and how Adhikar Setu helps citizens access them.',
    url: `${SITE_URL}/welfare-schemes`,
    type: 'website',
    images: [{ url: `${SITE_URL}/og-image.png`, width: 1200, height: 630 }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Government Welfare Schemes in India — Eligibility & How to Apply',
    description: 'PM-KISAN, PM Awas Yojana, Ayushman Bharat and more — how they work and how to access them.',
    images: [`${SITE_URL}/og-image.png`],
  },
  alternates: {
    canonical: `${SITE_URL}/welfare-schemes`,
  },
}

export default function WelfareSchemesPage() {
  const schemes = [
    { name: 'PM-KISAN', tag: 'Agriculture', desc: '₹6,000 per year in three instalments to eligible farmer families for crop input support.', id: 'pm-kisan', slug: '/scheme/pm-kisan' },
    { name: 'PM Awas Yojana', tag: 'Housing', desc: 'Financial assistance to build or improve homes for eligible families ("Housing for All").', id: 'pm-awas', slug: '/scheme/pm-awas-yojana' },
    { name: 'Ayushman Bharat', tag: 'Health', desc: 'Health insurance cover of up to ₹5 lakh per family per year for secondary and tertiary care.', id: 'ayushman', slug: '/scheme/ayushman-bharat' },
    { name: 'MGNREGA', tag: 'Employment', desc: 'Guaranteed 100 days of wage employment in a financial year to rural households.', id: 'mgnrega', slug: '/scheme/mgnrega' },
    { name: 'PDS / Ration', tag: 'Food', desc: 'Subsidised food grains and essentials to families holding a ration card (NFSA).', id: 'pds', slug: '/scheme/pds-ration-card' },
    { name: 'Mid-Day Meal', tag: 'Education', desc: 'Nutritious cooked meals served to schoolchildren to improve attendance and nutrition.', id: 'midday', slug: null },
    { name: 'Direct Benefit Transfer (DBT)', tag: 'Payments', desc: 'Subsidies and benefits paid directly into the bank account of the beneficiary.', id: 'dbt', slug: null },
    { name: 'Pension Schemes', tag: 'Social Security', desc: 'Monthly pensions for the elderly, widows and persons with disabilities.', id: 'pension', slug: '/scheme/pension-schemes' },
  ]

  const faq = [
    { q: 'What is Adhikar Setu?', a: 'Adhikar Setu is a secure, multilingual citizen-first platform for welfare governance in India. It helps citizens report grievances, verify documents like Aadhaar, check welfare eligibility and connect with community support in their own language.' },
    { q: 'How do I check my eligibility for a welfare scheme?', a: 'On Adhikar Setu you can report a grievance or query about any scheme and our platform connects you with the right community and guidance. Identity verification (Aadhaar e-KYC) unlocks access to verified citizen services.' },
    { q: 'Are these schemes the same as the official government portals?', a: 'Yes. Adhikar Setu explains and helps you access central and state welfare schemes. The official eligibility rules are set by the respective government departments and the UIDAI must issue your identity documents.' },
  ]

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faq.map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a },
    })),
  }

  const breadcrumbLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
      { '@type': 'ListItem', position: 2, name: 'Welfare Schemes', item: `${SITE_URL}/welfare-schemes` },
    ],
  }

  return (
    <main className="min-h-screen bg-white pt-24 pb-20 dark:bg-neutral-950">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }} />
      <div className="mx-auto max-w-4xl px-4 sm:px-6">
        <nav aria-label="Breadcrumb" className="mb-4 text-xs text-neutral-400">
          <Link href="/" className="hover:text-neutral-600 dark:hover:text-neutral-200">Home</Link>
          <span className="mx-2">/</span>
          <span>Welfare Schemes</span>
        </nav>

        <header>
          <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.22em] text-neutral-500">
            <Landmark size={14} /> Welfare Governance
          </p>
          <h1 className="mt-3 text-balance text-3xl font-bold tracking-tight sm:text-5xl">
            Government Welfare Schemes in India
          </h1>
          <p className="mt-4 text-lg text-neutral-600 dark:text-neutral-300">
            A plain-English guide to India&apos;s major central welfare schemes — what they are, who they
            are for, and how citizens access benefits through Adhikar Setu.
          </p>
        </header>

        <section className="mt-8 grid gap-4 sm:grid-cols-2">
          {schemes.map((s) => {
            const card = (
              <article className="flex h-full flex-col rounded-2xl border border-neutral-200 p-5 transition-colors hover:border-neutral-400 dark:border-white/10 dark:hover:border-white/30">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-bold">{s.name}</h2>
                  <span className="rounded-full bg-neutral-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-neutral-500 dark:bg-white/10">{s.tag}</span>
                </div>
                <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-300">{s.desc}</p>
                {s.slug && (
                  <p className="mt-auto pt-4 text-[13px] font-semibold text-neutral-950 dark:text-white">
                    Read the full guide <ArrowRight size={14} className="ml-1 inline" />
                  </p>
                )}
              </article>
            )
            return s.slug ? (
              <Link key={s.id} href={s.slug} className="group">{card}</Link>
            ) : (
              <div key={s.id}>{card}</div>
            )
          })}
        </section>

        <section className="mt-10">
          <h2 className="text-2xl font-bold">How Adhikar Setu helps citizens</h2>
          <div className="mt-4 space-y-3">
            {[
              { icon: BadgeCheck, t: 'Verify identity safely', d: 'Upload your official Offline e-KYC Aadhaar XML. The UIDAI digital signature is verified every time.' },
              { icon: Sparkles, t: 'Report & get AI help', d: 'Type your problem in your own language and AI categorises it and links you to a relevant community.' },
              { icon: ShieldCheck, t: 'Community support', d: 'Peer Connect lets you discuss issues with fellow citizens and authorities in public communities.' },
            ].map((f) => (
              <div key={f.t} className="flex items-start gap-3 rounded-2xl bg-neutral-50 p-4 dark:bg-white/5">
                <f.icon size={20} className="mt-0.5 shrink-0 text-neutral-700 dark:text-neutral-200" />
                <div>
                  <p className="font-semibold">{f.t}</p>
                  <p className="text-sm text-neutral-600 dark:text-neutral-300">{f.d}</p>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/verify"><span className="inline-flex items-center gap-2 rounded-full border border-neutral-300 px-5 py-2.5 text-sm font-semibold dark:border-white/20">Verify your Aadhaar <ArrowRight size={15} /></span></Link>
          </div>
        </section>

        <section className="mt-10">
          <h2 className="text-2xl font-bold">Frequently asked questions</h2>
          <div className="mt-4 space-y-4">
            {faq.map((f) => (
              <details key={f.q} className="group rounded-2xl border border-neutral-200 p-5 dark:border-white/10">
                <summary className="cursor-pointer font-semibold">{f.q}</summary>
                <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-300">{f.a}</p>
              </details>
            ))}
          </div>
        </section>
      </div>
    </main>
  )
}
