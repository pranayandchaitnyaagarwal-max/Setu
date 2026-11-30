import Link from 'next/link'
import { ArrowRight, CheckCircle2, FileText, ShieldCheck, Timer } from 'lucide-react'

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://sabka-adhikar.vercel.app'

export const metadata = {
  title: 'Grievance Redressal in India — How to Report a Government Problem',
  description:
    'How to register and track a public grievance in India. Report pension, water, roads, ration, electricity and other government issues easily in your language with Adhikar Setu — get a tracking ID and community support.',
  keywords: [
    'grievance redressal India', 'report government problem', 'register grievance online',
    'public grievance', 'CMO grievance', 'pension complaint', 'ration card complaint',
    'track grievance status', 'Adhikar Setu grievance',
  ],
  openGraph: {
    title: 'Grievance Redressal in India — How to Report a Government Problem',
    description:
      'Report pension, water, roads, ration and electricity problems in your own language, get a tracking ID and community support with Adhikar Setu.',
    url: `${SITE_URL}/grievance-redressal`,
    type: 'website',
    images: [{ url: `${SITE_URL}/og-image.png`, width: 1200, height: 630 }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Grievance Redressal in India — How to Report a Government Problem',
    description: 'Report pension, water, roads, ration and electricity problems in your own language.',
    images: [`${SITE_URL}/og-image.png`],
  },
  alternates: {
    canonical: `${SITE_URL}/grievance-redressal`,
  },
}

export default function GrievanceRedressalPage() {
  const steps = [
    { n: '1', icon: FileText, t: 'Describe your problem', d: 'Type your issue in any language — for example “My pension payment is delayed for 3 months”.' },
    { n: '2', icon: SparkleIcon, t: 'AI categorises it', d: 'Adhikar Setu automatically sorts your grievance into the right category, like Pension or Water Supply.' },
    { n: '3', icon: Timer, t: 'Get a tracking ID', d: 'You receive a unique tracking ID to follow up on your case.' },
    { n: '4', icon: ShieldCheck, t: 'Community support', d: 'You can join a community of citizens facing the same issue for shared help and pressure.' },
  ]

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'HowTo',
    name: 'How to report and track a grievance in India',
    step: steps.map((s) => ({ '@type': 'HowToStep', position: s.n, name: s.t, text: s.d })),
  }

  const breadcrumbLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
      { '@type': 'ListItem', position: 2, name: 'Grievance Redressal', item: `${SITE_URL}/grievance-redressal` },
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
          <span>Grievance Redressal</span>
        </nav>

        <header>
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-neutral-500">Citizen Services</p>
          <h1 className="mt-3 text-balance text-3xl font-bold tracking-tight sm:text-5xl">Grievance Redressal in India</h1>
          <p className="mt-4 text-lg text-neutral-600 dark:text-neutral-300">
            Have a problem with a government service — a delayed pension, a broken water line, a ration
            issue? Here is how to report it clearly, get a tracking ID and get community-backed help.
          </p>
        </header>

        <section className="mt-8 grid gap-4 sm:grid-cols-2">
          {steps.map((s) => (
            <div key={s.n} className="rounded-2xl border border-neutral-200 p-5 dark:border-white/10">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-neutral-950 text-sm font-bold text-white dark:bg-white dark:text-neutral-950">{s.n}</span>
                <s.icon size={18} className="text-neutral-500" />
              </div>
              <h2 className="mt-3 text-lg font-bold">{s.t}</h2>
              <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-300">{s.d}</p>
            </div>
          ))}
        </section>

        <section className="mt-10 rounded-2xl bg-neutral-950 p-6 text-white dark:border dark:border-white/10">
          <h2 className="text-xl font-bold">Why report grievances here?</h2>
          <ul className="mt-3 space-y-2 text-sm text-white/80">
            <li className="flex items-start gap-2"><CheckCircle2 size={16} className="mt-0.5 shrink-0 text-green-400" /> Works in your own language — voice and text.</li>
            <li className="flex items-start gap-2"><CheckCircle2 size={16} className="mt-0.5 shrink-0 text-green-400" /> AI understands and files your problem correctly.</li>
            <li className="flex items-start gap-2"><CheckCircle2 size={16} className="mt-0.5 shrink-0 text-green-400" /> Your identity is verified safely via Aadhaar e-KYC XML.</li>
            <li className="flex items-start gap-2"><CheckCircle2 size={16} className="mt-0.5 shrink-0 text-green-400" /> Only locations inside India are accepted for reports.</li>
          </ul>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link href="/communities"><span className="inline-flex items-center gap-2 rounded-full border border-white/30 px-5 py-2.5 text-sm font-semibold">Browse communities <ArrowRight size={15} /></span></Link>
          </div>
        </section>
      </div>
    </main>
  )
}

function SparkleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z" /></svg>
  )
}
