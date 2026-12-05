import Link from 'next/link'
import { SITE_URL } from '@/lib/siteUrl'

export const metadata = {
  title: 'Terms of Use',
  description:
    'The terms for using Sabka Adhikar: what the platform is, what it is not, account and community rules, and the limits of the guidance it publishes.',
  alternates: { canonical: `${SITE_URL}/terms` },
  openGraph: {
    title: 'Terms of Use | Sabka Adhikar',
    description: 'What Sabka Adhikar is, what it is not, and the rules for using it.',
    url: `${SITE_URL}/terms`,
    type: 'website',
  },
}

const SECTIONS = [
  {
    h: 'What this platform is',
    p: 'Sabka Adhikar is an independent citizen platform for reporting welfare problems, verifying documents, reading scheme guides and talking to other citizens. It is run by a private team. It is not a government department, and using it does not create any official application, appeal or complaint until a department accepts it through its own channel.',
  },
  {
    h: 'What it is not',
    p: 'The guides explain how schemes generally work. They are not legal advice, not an official notification, and not a promise of eligibility or payment. Decisions on any individual case rest with the administering department. Where a deadline or amount matters to you, confirm it on the official portal we link to.',
  },
  {
    h: 'Your account',
    p: 'You need an account to file a grievance or post in a community. Keep your password private, use an email address you control, and do not create accounts for other people without their consent. You are responsible for activity under your account.',
  },
  {
    h: 'Acceptable use',
    p: 'Do not post another person’s identity documents, phone number or address without their consent. Do not impersonate an official, offer to take money to process an application, or post content that is abusive, discriminatory or deliberately false. Do not attempt to scrape, overload or probe the platform.',
  },
  {
    h: 'Community rules',
    p: 'Communities exist so people with the same problem can help each other. Keep posts on the issue at hand, assume good faith, and do not share personal data in public threads. Moderators may remove posts or restrict accounts that break these rules.',
  },
  {
    h: 'Content you post',
    p: 'You keep ownership of what you write. By posting, you allow the platform to display it to the audience you posted it for and to store it so the thread stays readable. We do not sell your content.',
  },
  {
    h: 'No guarantee of outcome',
    p: 'Filing a grievance creates a record and a tracking ID. It does not oblige any department to act, and we cannot guarantee a response time or a result. We will show you the status that the department or the community provides.',
  },
  {
    h: 'Changes',
    p: 'These terms may change as the platform changes. The current version always lives at this address, and material changes will be noted on the page.',
  },
]

export default function TermsPage() {
  return (
    <main className="min-h-screen bg-white pt-24 pb-20 dark:bg-neutral-950">
      <div className="mx-auto max-w-3xl px-4 sm:px-6">
        <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-neutral-500">
          Trust &amp; transparency
        </p>
        <h1 className="mt-3 text-balance text-3xl font-bold tracking-tight sm:text-5xl">
          Terms of use
        </h1>
        <p className="mt-4 text-lg text-neutral-600 dark:text-neutral-300">
          The rules for using Sabka Adhikar, in plain language.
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

        <p className="mt-12 text-xs text-neutral-500">
          Related: <Link href="/privacy" className="underline">Privacy</Link> ·{' '}
          <Link href="/editorial-policy" className="underline">Editorial policy</Link> ·{' '}
          <Link href="/about" className="underline">About</Link>
        </p>
      </div>
    </main>
  )
}
