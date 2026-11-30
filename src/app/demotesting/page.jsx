import { redirect } from 'next/navigation'
import Link from 'next/link'
import ErrorBoundary from '@/components/ErrorBoundary'
import DemoView from '@/components/DemoView'

export const dynamic = 'force-dynamic'

export const metadata = {
  title: 'Private Demo | Adhikar Setu',
  description:
    'Private testing sandbox for Adhikar Setu — grievance reporting, AI categorisation, Peer Connect, Aadhaar e-KYC, schemes and India-only location validation.',
  robots: { index: false, follow: false },
}

// Fully private: no public links point here, and a shared secret in the URL is
// required to open it. Set DEMO_ACCESS_KEY in your Vercel environment.
const DEMO_ACCESS_KEY = process.env.DEMO_ACCESS_KEY || 'adhikar-setu-demo-change-me'

export default async function DemotestingPage({ searchParams }) {
  const key = String(searchParams?.k || '')
  if (key !== DEMO_ACCESS_KEY) {
    redirect('/')
  }
  return (
    <main className="min-h-screen bg-white pt-10 pb-20 dark:bg-neutral-950">
      <div className="mx-auto max-w-4xl px-4 sm:px-6">
        <div className="mb-6 rounded-2xl border border-amber-300/60 bg-amber-50 p-4 text-sm text-amber-800 dark:border-amber-400/30 dark:bg-amber-400/10 dark:text-amber-200">
          <p className="font-semibold">Private testing sandbox</p>
          <p className="mt-1 text-xs opacity-80">
            This page is not linked anywhere and is blocked from search engines. It shares the same sandbox as the
            demo preview — no real data is used. <Link href="/demo" className="underline">Open the standalone demo</Link>.
          </p>
        </div>
      </div>
      <ErrorBoundary>
        <DemoView />
      </ErrorBoundary>
    </main>
  )
}