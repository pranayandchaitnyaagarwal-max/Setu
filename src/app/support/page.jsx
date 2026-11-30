import Link from 'next/link'
import {
  ArrowRight, BookOpen, CheckCheck, FileQuestion, Languages, LifeBuoy, LockKeyhole, MessageCircleQuestion, Send,
} from 'lucide-react'
import SahayakChat from '@/components/SahayakChat'

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://sabka-adhikar.vercel.app'

export const metadata = {
  title: 'Support — Adhikar Setu',
  description:
    'Get help with Adhikar Setu: chat with Sahayak, read answers to common questions about grievances, Aadhaar verification, welfare schemes, communities and languages.',
  keywords: ['Adhikar Setu support', 'help', 'FAQ', 'how to file grievance', 'how to verify aadhaar', 'support chat'],
  openGraph: {
    title: 'Support — Adhikar Setu',
    description: 'Chat with Sahayak and get answers to common questions about grievances, verification and welfare schemes.',
    url: `${SITE_URL}/support`,
    type: 'website',
    images: [{ url: `${SITE_URL}/og-image.png`, width: 1200, height: 630 }],
  },
  alternates: {
    canonical: `${SITE_URL}/support`,
  },
}

export default function SupportPage() {
  const faqs = [
    {
      icon: FileQuestion,
      q: 'How do I file and track a grievance?',
      a: 'Sign in, open the Dashboard and use the Report form. Describe your problem in any language, and your location is added automatically. You get a tracking ID right away and can follow its status from the Dashboard, or find others facing the same issue in Peer Connect.',
      links: [
        { href: '/dashboard', label: 'Open dashboard' },
        { href: '/grievance-redressal', label: 'Grievance guide' },
        { href: '/communities', label: 'Browse communities' },
      ],
    },
    {
      icon: LockKeyhole,
      q: 'How do I verify my Aadhaar?',
      a: 'On the Aadhaar Verification page you upload your off-line e-KYC XML file. Adhikar Setu checks UIDAI’s real digital signature — a hand-typed or modified XML is rejected. Numbers are always shown masked, and your data stays private.',
      links: [{ href: '/aadhaar-ekyc', label: 'Verify Aadhaar' }],
    },
    {
      icon: Languages,
      q: 'How do I change the language?',
      a: 'Open Settings from your dashboard, or use the language menu in the top bar. Adhikar Setu supports 50 Indian languages plus English — Sahayak will answer in the language you use.',
      links: [{ href: '/dashboard/settings', label: 'Open settings' }],
    },
    {
      icon: CheckCheck,
      q: 'Is Adhikar Setu free and official?',
      a: 'Yes, it is completely free. Adhikar Setu is an independent citizen project created by three students — Dhairyash Singh, Pranay Agarwal and Avyan Tejas. It is not a government website and does not disburse payments, but it guides you through official schemes and verified services.',
      links: [{ href: '/feedback', label: 'Share feedback' }],
    },
    {
      icon: LifeBuoy,
      q: 'Sahayak gave a wrong or unclear answer — what now?',
      a: 'Tell me more detail and I will try again, or re-ask in your own language. For official, final information like helplines or document status, always check the official government portal or the myAadhaar account.',
    },
  ]

  const resources = [
    { href: '/feedback', icon: Send, t: 'Feedback', d: 'Report a bug or suggest a feature.' },
    { href: '/verify', icon: LockKeyhole, t: 'Verify Aadhaar', d: 'Check your off-line e-KYC XML.' },
    { href: '/welfare-schemes', icon: BookOpen, t: 'Welfare schemes', d: 'PM-KISAN, MGNREGA, Ayushman and more.' },
    { href: '/communities', icon: MessageCircleQuestion, t: 'Communities', d: 'Join citizens facing the same issues.' },
  ]

  return (
    <main className="min-h-screen bg-white pt-24 pb-20 dark:bg-neutral-950">
      <div className="mx-auto max-w-5xl px-4 sm:px-6">
        <nav aria-label="Breadcrumb" className="mb-4 text-xs text-neutral-400">
          <Link href="/" className="hover:text-neutral-600 dark:hover:text-neutral-200">Home</Link>
          <span className="mx-2">/</span>
          <span>Support</span>
        </nav>

        <header className="text-center">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-neutral-500">Citizen Services</p>
          <h1 className="mt-3 text-balance text-3xl font-bold tracking-tight sm:text-5xl">How can we help?</h1>
          <p className="mx-auto mt-4 max-w-2xl text-lg text-neutral-600 dark:text-neutral-300">
            Ask Sahayak below — it knows the whole platform and replies in your language. Or browse the common questions
            and reach the right page directly.
          </p>
        </header>

        {/* Sahayak chat */}
        <section className="mx-auto mt-8 max-w-2xl">
          <div className="overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-sm dark:border-white/10 dark:bg-neutral-900">
            <div className="flex items-center gap-2.5 border-b border-neutral-200 bg-neutral-50 px-4 py-3 dark:border-white/10 dark:bg-neutral-900">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-indigo-600 text-white">
                <LifeBuoy size={16} />
              </span>
              <div>
                <p className="text-sm font-semibold leading-tight">Sahayak</p>
                <p className="text-[11px] leading-tight text-emerald-600 dark:text-emerald-400">
                  <span className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-500 align-middle" /> Your support assistant
                </p>
              </div>
            </div>
            <SahayakChat compact />
          </div>
        </section>

        {/* FAQ */}
        <section className="mt-12">
          <h2 className="text-center text-2xl font-bold">Common questions</h2>
          <div className="mt-6 space-y-3">
            {faqs.map((f) => (
              <details key={f.q} className="group rounded-2xl border border-neutral-200 bg-white p-5 dark:border-white/10 dark:bg-white/[0.03]">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-base font-semibold [&::-webkit-details-marker]:hidden">
                  <span className="flex items-center gap-3">
                    <f.icon size={18} className="shrink-0 text-neutral-400" />
                    {f.q}
                  </span>
                  <span className="text-neutral-400 transition group-open:rotate-45">+</span>
                </summary>
                <p className="mt-3 text-sm leading-relaxed text-neutral-600 dark:text-neutral-300">{f.a}</p>
                {f.links && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {f.links.map((l) => (
                      <Link key={l.href} href={l.href} className="inline-flex items-center gap-1.5 rounded-full border border-neutral-300 px-4 py-1.5 text-xs font-semibold transition hover:bg-neutral-100 dark:border-white/15 dark:hover:bg-white/10">
                        {l.label} <ArrowRight size={12} />
                      </Link>
                    ))}
                  </div>
                )}
              </details>
            ))}
          </div>
        </section>

        {/* Resources */}
        <section className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {resources.map((r) => (
            <Link key={r.href} href={r.href} className="group rounded-2xl border border-neutral-200 p-5 transition hover:border-neutral-300 dark:border-white/10 dark:hover:border-white/25">
              <r.icon size={20} className="text-neutral-400 transition group-hover:text-neutral-700 dark:group-hover:text-neutral-200" />
              <p className="mt-3 text-sm font-bold">{r.t}</p>
              <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">{r.d}</p>
            </Link>
          ))}
        </section>
      </div>
    </main>
  )
}