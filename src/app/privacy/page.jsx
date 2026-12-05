import Link from 'next/link'
import { SITE_URL } from '@/lib/siteUrl'

export const metadata = {
  title: 'Privacy Policy',
  description:
    'What Sabka Adhikar collects, why it is collected, who processes it, how long it is kept, and how to have it deleted.',
  alternates: { canonical: `${SITE_URL}/privacy` },
  openGraph: {
    title: 'Privacy Policy | Sabka Adhikar',
    description: 'What Sabka Adhikar collects, why, who processes it, and how to delete it.',
    url: `${SITE_URL}/privacy`,
    type: 'website',
  },
}

const SECTIONS = [
  {
    h: 'What we collect',
    p: 'An account needs an email address and a password, or a Google sign-in. If you file a grievance we store what you write, the category you choose, any location you attach, and the status updates that follow. If you post in a community, the post and your display name are stored. If you use voice input, the recording is sent for transcription and the resulting text is what gets saved.',
  },
  {
    h: 'Why we collect it',
    p: 'To create and secure your account, to route a grievance to the right category, to let you track its status, and to show your posts to the community you posted in. We do not sell personal data, and we do not use grievance content for advertising.',
  },
  {
    h: 'Who processes it',
    p: 'The site is hosted on Vercel. Account and grievance records are stored in a managed PostgreSQL database. Voice recordings are transcribed by a speech-to-text provider and are not retained after the transcript is returned. Google sign-in, when used, is handled by Google. Each provider processes data only to deliver that service.',
  },
  {
    h: 'Aadhaar documents',
    p: 'If you verify an Aadhaar offline e-KYC file, the file is checked against UIDAI’s digital signature. Numbers are stored masked and are never shown in full or shared with other citizens. Verification is used only to confirm that the account belongs to the person filing.',
  },
  {
    h: 'Cookies and local storage',
    p: 'We use local storage to remember your language and light or dark theme. Sign-in uses a session cookie. We do not run third-party advertising or cross-site tracking scripts.',
  },
  {
    h: 'How long we keep it',
    p: 'Grievances and community posts are kept while your account is active so the record stays useful to you and to moderators. Transcription audio is discarded once the transcript is produced. You can ask for your account and its content to be deleted.',
  },
  {
    h: 'Your choices',
    p: 'You can edit your profile, delete a post, or ask us to delete your account and the grievances attached to it. Use the feedback form and include the email address on the account. We will confirm when the deletion is complete.',
  },
  {
    h: 'Children',
    p: 'The platform is intended for adults filing their own grievances or helping a family member. It is not directed at children under 13, and we do not knowingly collect their data.',
  },
]

export default function PrivacyPage() {
  return (
    <main className="min-h-screen bg-white pt-24 pb-20 dark:bg-neutral-950">
      <div className="mx-auto max-w-3xl px-4 sm:px-6">
        <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-neutral-500">
          Trust &amp; transparency
        </p>
        <h1 className="mt-3 text-balance text-3xl font-bold tracking-tight sm:text-5xl">
          Privacy policy
        </h1>
        <p className="mt-4 text-lg text-neutral-600 dark:text-neutral-300">
          A short, plain account of what this platform holds about you and why.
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
          Questions or a deletion request: use the{' '}
          <Link href="/feedback" className="underline">feedback form</Link>. Related:{' '}
          <Link href="/terms" className="underline">Terms</Link> ·{' '}
          <Link href="/editorial-policy" className="underline">Editorial policy</Link>
        </p>
      </div>
    </main>
  )
}
