import { SITE_URL } from '@/lib/siteUrl'
import ErrorBoundary from '@/components/ErrorBoundary'
import PeerConnect from '@/components/PeerConnect'

export const dynamic = 'force-dynamic'

export const metadata = {
  title: 'Citizen Communities',
  description:
    'Join public citizen communities on Sabka Adhikar to discuss welfare issues, share local problems and find community help on government schemes.',
  alternates: { canonical: `${SITE_URL}/communities` },
}

export default function CommunitiesPage() {
  return (
    <main className="min-h-screen pt-20 pb-10 sm:pt-24 sm:pb-16">
      <div className="mx-auto max-w-content px-3 sm:px-6">
        <div className="mb-4 sm:mb-5">
          <h1 className="text-xl font-bold tracking-tight sm:text-3xl">Communities</h1>
          <p className="mt-0.5 text-sm text-neutral-500 dark:text-neutral-400 sm:mt-1">
            Open citizen communities. Anyone can browse and join the conversation.
          </p>
        </div>
        <ErrorBoundary>
          <PeerConnect />
        </ErrorBoundary>
      </div>
    </main>
  )
}
