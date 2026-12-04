import { redirect } from 'next/navigation'
import ErrorBoundary from '@/components/ErrorBoundary'
import DemoView from '@/components/DemoView'

export const dynamic = 'force-dynamic'

export const metadata = {
  title: 'Interactive Demo | Sabka Adhikar',
  description:
    'Explore every feature of Sabka Adhikar — grievance reporting, AI categorisation, welfare communities (Peer Connect), Aadhaar e-KYC, schemes and India-only location validation. Sample environment, no real data.',
  robots: { index: false, follow: false },
}

// The demo is no longer linked from any public page. Requiring a secret key
// keeps the interactive sandbox private while it stays available for
// demonstrations. Set DEMO_ACCESS_KEY in your Vercel environment.
const DEMO_ACCESS_KEY = process.env.DEMO_ACCESS_KEY || 'adhikar-setu-demo-change-me'

export default async function DemoPage({ searchParams }) {
  const key = String(searchParams?.k || '')
  if (key !== DEMO_ACCESS_KEY) {
    redirect('/')
  }
  return (
    <main className="min-h-screen bg-white pt-10 pb-20 dark:bg-neutral-950">
      <ErrorBoundary>
        <DemoView />
      </ErrorBoundary>
    </main>
  )
}