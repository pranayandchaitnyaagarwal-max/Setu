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
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        '@id': `${SITE_URL}/communities#webpage`,
        url: `${SITE_URL}/communities`,
        name: 'Citizen Communities',
        description:
          'Public citizen communities for discussing welfare issues and finding community help on government schemes in India.',
        isPartOf: { '@id': `${SITE_URL}/#website` },
        inLanguage: 'en-IN',
      },
      {
        '@type': 'BreadcrumbList',
        '@id': `${SITE_URL}/communities#breadcrumb`,
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
          { '@type': 'ListItem', position: 2, name: 'Communities', item: `${SITE_URL}/communities` },
        ],
      },
    ],
  }

  return (
    <main className="min-h-screen pt-20 pb-10 sm:pt-24 sm:pb-16">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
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
