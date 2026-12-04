import { SITE_URL } from '@/lib/siteUrl'
import Link from 'next/link'
import {
  ArrowRight,
  BookOpen,
  Building2,
  Fingerprint,
  Github,
  Languages,
  MessageSquare,
  ShieldCheck,
} from 'lucide-react'

const REPO_URL = 'https://github.com/pranayandchaitnyaagarwal-max/Setu'

export const metadata = {
  title: 'About — Sabka Adhikar',
  description:
    'Sabka Adhikar is an independent, multilingual citizen platform for welfare governance in India. Learn what the name means, what the platform does, how verification works, and who builds it.',
  keywords: [
    'about Sabka Adhikar', 'what is Sabka Adhikar', 'Sabka Adhikar meaning',
    'welfare governance platform India', 'citizen grievance platform', 'Sabka Adhikar founders',
  ],
  openGraph: {
    title: 'About Sabka Adhikar',
    description:
      'An independent, multilingual citizen platform for welfare governance in India — grievance redressal, document verification and scheme access.',
    url: `${SITE_URL}/about`,
    type: 'website',
    images: [{ url: `${SITE_URL}/og-image.png`, width: 1200, height: 630, alt: 'About Sabka Adhikar' }],
  },
  alternates: { canonical: `${SITE_URL}/about` },
}

const PILLARS = [
  {
    icon: MessageSquare,
    title: 'Grievance redressal',
    body: 'Citizens report a problem in their own language, attach their location, and receive a tracking ID. Officials see the same record and update its status, so the loop closes in public rather than in a queue nobody can see.',
    href: '/grievance-redressal',
    cta: 'How grievances work',
  },
  {
    icon: Fingerprint,
    title: 'Document verification',
    body: 'Aadhaar off-line e-KYC XML files are checked against UIDAI’s digital signature. A hand-edited file fails the check. Numbers are shown masked, and documents are never used for anything beyond verifying the citizen.',
    href: '/aadhaar-ekyc',
    cta: 'Verify a document',
  },
  {
    icon: BookOpen,
    title: 'Welfare scheme guides',
    body: 'Each guide explains eligibility, the documents needed and the exact steps to apply for a scheme — written plainly, without the circular language that keeps eligible people away.',
    href: '/welfare-schemes',
    cta: 'Browse schemes',
  },
  {
    icon: Languages,
    title: 'Language and community',
    body: 'The platform works across Indian languages, with text and voice input. Citizens facing the same issue can find each other in communities instead of solving the same problem alone.',
    href: '/communities',
    cta: 'Explore communities',
  },
]

export default function AboutPage() {
  const about = {
    '@context': 'https://schema.org',
    '@type': 'AboutPage',
    name: 'About Sabka Adhikar',
    url: `${SITE_URL}/about`,
    description:
      'Sabka Adhikar is an independent, multilingual citizen platform for welfare governance in India.',
    isPartOf: { '@type': 'WebSite', name: 'Sabka Adhikar', url: SITE_URL },
    about: { '@id': `${SITE_URL}/#organization` },
  }
  const org = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': `${SITE_URL}/#organization`,
    name: 'Sabka Adhikar',
    alternateName: ['SabkaAdhikar', 'Adhikar Setu', 'सबका अधिकार'],
    url: SITE_URL,
    logo: `${SITE_URL}/logo.png`,
    image: `${SITE_URL}/og-image.png`,
    description:
      'An independent, multilingual citizen platform for welfare governance in India: grievance redressal, document verification, welfare scheme guides and citizen communities.',
    foundingDate: '2025',
    founders: [
      { '@type': 'Person', name: 'Dhairyash Singh' },
      { '@type': 'Person', name: 'Pranay Agarwal' },
      { '@type': 'Person', name: 'Avyan Tejas' },
    ],
    knowsAbout: [
      'Welfare Governance', 'Grievance Redressal', 'Government Schemes',
      'Aadhaar Verification', 'Direct Benefit Transfer', 'Digital Public Infrastructure',
    ],
    slogan: 'Sabka adhikar, ek hi setu.',
    areaServed: { '@type': 'Country', name: 'India' },
    sameAs: [REPO_URL],
    contactPoint: {
      '@type': 'ContactPoint',
      contactType: 'customer support',
      url: `${SITE_URL}/support`,
      availableLanguage: ['en', 'hi'],
      areaServed: 'IN',
    },
  }

  return (
    <main className="min-h-screen bg-white pt-24 pb-20 dark:bg-neutral-950">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(about) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(org) }} />

      <div className="mx-auto max-w-5xl px-4 sm:px-6">
        <nav aria-label="Breadcrumb" className="mb-4 text-xs text-neutral-400">
          <Link href="/" className="hover:text-neutral-600 dark:hover:text-neutral-200">Home</Link>
          <span className="mx-2">/</span>
          <span>About</span>
        </nav>

        <header className="text-center">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-neutral-500">About the platform</p>
          <h1 className="mt-3 text-balance text-3xl font-bold tracking-tight sm:text-5xl">
            Sabka Adhikar, in plain words
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-lg text-neutral-600 dark:text-neutral-300">
            Sabka Adhikar is an independent, citizen-first platform for welfare governance in India. It brings
            grievances, document verification, scheme guides and citizen communities into one place — in the language
            people actually speak.
          </p>
        </header>

        <section className="mx-auto mt-12 max-w-3xl rounded-3xl border border-neutral-200 bg-neutral-50 p-7 dark:border-white/10 dark:bg-white/[0.03]">
          <h2 className="text-xl font-bold">What the name means</h2>
          <p className="mt-3 text-sm leading-relaxed text-neutral-600 dark:text-neutral-300">
            <span className="font-semibold text-neutral-900 dark:text-white">Sabka</span> means everyone&apos;s.{' '}
            <span className="font-semibold text-neutral-900 dark:text-white">Adhikar</span> means rights. Together, the
            name is the promise: every citizen&apos;s rights, without exception — and the platform is the bridge that
            makes them reachable. The tagline,
            <em> Sabka adhikar, ek hi setu</em> — everyone&apos;s rights, one bridge — says the same thing in one line.
          </p>
          <p className="mt-3 text-sm leading-relaxed text-neutral-600 dark:text-neutral-300">
            It is a citizen-tech project, not a government portal. It does not disburse money or issue documents. It
            helps people understand what they qualify for, prepare the right paperwork, and follow a complaint until it
            is answered.
          </p>
        </section>

        <section className="mt-14">
          <h2 className="text-center text-2xl font-bold">What the platform does</h2>
          <div className="mt-7 grid gap-5 sm:grid-cols-2">
            {PILLARS.map((p) => (
              <div key={p.title} className="rounded-2xl border border-neutral-200 p-6 dark:border-white/10">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-neutral-950 text-white dark:bg-white dark:text-neutral-950">
                  <p.icon size={18} aria-hidden="true" />
                </span>
                <h3 className="mt-4 text-base font-bold">{p.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-neutral-600 dark:text-neutral-300">{p.body}</p>
                <Link href={p.href} className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-neutral-900 dark:text-white">
                  {p.cta} <ArrowRight size={12} aria-hidden="true" />
                </Link>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-14 grid gap-5 lg:grid-cols-2">
          <div className="rounded-2xl border border-neutral-200 p-6 dark:border-white/10">
            <div className="flex items-center gap-2">
              <ShieldCheck size={18} className="text-neutral-400" aria-hidden="true" />
              <h2 className="text-base font-bold">How verification works</h2>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-neutral-600 dark:text-neutral-300">
              Aadhaar documents are verified by checking UIDAI’s digital signature on the off-line e-KYC file. If the
              signature does not match, the file is rejected — there is no “trust me” path. Government officials go
              through a separate route: they confirm an official mailbox with a one-time code, then a moderator checks
              the posting against the department directory before any write access is granted. Confirmed postings are
              re-checked every six months, because officials transfer.
            </p>
          </div>
          <div className="rounded-2xl border border-neutral-200 p-6 dark:border-white/10">
            <div className="flex items-center gap-2">
              <Building2 size={18} className="text-neutral-400" aria-hidden="true" />
              <h2 className="text-base font-bold">Who builds it</h2>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-neutral-600 dark:text-neutral-300">
              Sabka Adhikar is built by three students — Dhairyash Singh, Pranay Agarwal and Avyan Tejas — as a public-good
              project. The source is open on GitHub, and the platform is funded without advertising or paid tiers.
            </p>
            <a
              href={REPO_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-neutral-300 px-4 py-1.5 text-xs font-semibold transition hover:bg-neutral-100 dark:border-white/15 dark:hover:bg-white/10"
            >
              <Github size={13} aria-hidden="true" /> View the source
            </a>
          </div>
        </section>

        <section className="mx-auto mt-14 max-w-3xl rounded-3xl border border-neutral-200 p-7 dark:border-white/10">
          <h2 className="text-xl font-bold">Independence and limits</h2>
          <ul className="mt-3 space-y-2.5 text-sm leading-relaxed text-neutral-600 dark:text-neutral-300">
            <li>• Sabka Adhikar is not a government website and is not affiliated with any department.</li>
            <li>• It does not disburse benefits, approve applications or issue certificates.</li>
            <li>• Scheme details are guides, not legal advice; always confirm on the official portal.</li>
            <li>• Personal data is used only to provide the service and is never sold.</li>
          </ul>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/welfare-schemes" className="inline-flex items-center gap-2 rounded-full bg-neutral-950 px-6 py-3 text-sm font-semibold text-white dark:bg-white dark:text-neutral-950">
              Explore welfare schemes <ArrowRight size={15} aria-hidden="true" />
            </Link>
            <Link href="/support" className="inline-flex items-center gap-2 rounded-full border border-neutral-300 px-6 py-3 text-sm font-semibold dark:border-white/15">
              Get support
            </Link>
          </div>
        </section>
      </div>
    </main>
  )
}
