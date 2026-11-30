import Link from 'next/link'
import { ArrowRight, CheckCircle2, Eye, MessagesSquare, Sparkles, Star } from 'lucide-react'
import FeedbackForm from '@/components/FeedbackForm'

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://sabka-adhikar.vercel.app'

export const metadata = {
  title: 'Share Feedback — Adhikar Setu',
  description:
    'Tell the Adhikar Setu team what works, what is broken and what to build next. Thank you for helping improve India’s citizen welfare platform.',
  keywords: ['Adhikar Setu feedback', 'feedback', 'suggest a feature', 'report a problem', 'help improve the platform'],
  openGraph: {
    title: 'Share Feedback — Adhikar Setu',
    description: 'Tell the team what works, what is broken and what to build next.',
    url: `${SITE_URL}/feedback`,
    type: 'website',
    images: [{ url: `${SITE_URL}/og-image.png`, width: 1200, height: 630 }],
  },
  alternates: {
    canonical: `${SITE_URL}/feedback`,
  },
}

export default function FeedbackPage() {
  const promises = [
    { icon: Eye, t: 'Every message is read', d: 'Your feedback goes straight to the team (never into an AI bin), and it is reviewed regularly.' },
    { icon: Sparkles, t: 'It shapes the roadmap', d: 'Popular requests — new schemes, languages, features — rise to the top and get built.' },
    { icon: MessagesSquare, t: 'Quick problems, quick help', d: 'Something broken? Tell us, or ask Sahayak on the support page for an instant fix.' },
  ]

  return (
    <main className="min-h-screen bg-white pt-24 pb-20 dark:bg-neutral-950">
      <div className="mx-auto max-w-4xl px-4 sm:px-6">
        <nav aria-label="Breadcrumb" className="mb-4 text-xs text-neutral-400">
          <Link href="/" className="hover:text-neutral-600 dark:hover:text-neutral-200">Home</Link>
          <span className="mx-2">/</span>
          <span>Feedback</span>
        </nav>

        <header>
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-neutral-500">Citizen Services</p>
          <h1 className="mt-3 text-balance text-3xl font-bold tracking-tight sm:text-5xl">Share your feedback</h1>
          <p className="mt-4 text-lg text-neutral-600 dark:text-neutral-300">
            Found a bug, loved a feature, or wish a scheme was covered? Tell us — every message is read and shapes
            what we build next for Adhikar Setu.
          </p>
        </header>

        <section className="mt-8 grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
          <FeedbackForm />

          <aside className="space-y-4">
            <div className="rounded-2xl border border-neutral-200 bg-neutral-50 p-6 dark:border-white/10 dark:bg-white/5">
              <h2 className="flex items-center gap-2 text-lg font-bold">
                <CheckCircle2 size={18} className="text-emerald-600 dark:text-emerald-400" />
                What happens next?
              </h2>
              <ul className="mt-4 space-y-4">
                {promises.map((p) => (
                  <li key={p.t} className="flex items-start gap-3">
                    <p.icon size={18} className="mt-0.5 shrink-0 text-neutral-400" />
                    <div>
                      <p className="text-sm font-semibold">{p.t}</p>
                      <p className="mt-0.5 text-sm text-neutral-600 dark:text-neutral-300">{p.d}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl border border-neutral-200 p-6 dark:border-white/10">
              <h2 className="flex items-center gap-2 text-lg font-bold">
                <Star size={18} className="text-amber-400" />
                Quick help
              </h2>
              <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-300">
                Looking for an answer right now? Sahayak can help with grievances, scheme queries and verification
                instantly.
              </p>
              <Link href="/support" className="mt-4 inline-flex items-center gap-2 rounded-full bg-neutral-950 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-neutral-800 dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200">
                Visit the support page <ArrowRight size={15} />
              </Link>
            </div>
          </aside>
        </section>
      </div>
    </main>
  )
}