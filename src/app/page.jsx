import Hero from '@/components/Hero'
import WhySetu from '@/components/WhySetu'
import SchemeLinks from '@/components/SchemeLinks'
import BentoGrid from '@/components/BentoGrid'
import PolicyCaseStudies from '@/components/PolicyCaseStudies'
import Oversight from '@/components/Oversight'

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://sabka-adhikar.vercel.app'

export const metadata = {
  title: 'Adhikar Setu — Welfare Governance. Every Citizen. Every Right.',
  description:
    'Adhikar Setu is a secure, multilingual, citizen-first platform for welfare governance. Report grievances, verify Aadhaar documents, check eligibility for government schemes, and get community help in your own language.',
}

function JsonLd() {
  const org = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': `${SITE_URL}/#organization`,
    name: 'Adhikar Setu',
    alternateName: ['AdhikarSetu', 'Sabka Adhikar', 'अधिकार सेतु'],
    url: SITE_URL,
    logo: `${SITE_URL}/logo.png`,
    image: `${SITE_URL}/og-image.png`,
    description:
      'A secure, multilingual, citizen-first digital platform for welfare governance in India — grievance redressal, document verification and scheme access.',
    foundingDate: '2025',
    founder: [
      { '@type': 'Person', name: 'Dhairyash Singh' },
      { '@type': 'Person', name: 'Pranay Agarwal' },
      { '@type': 'Person', name: 'Avyan Tejas' },
    ],
    knowsAbout: ['Welfare Governance', 'Grievance Redressal', 'Government Schemes', 'Aadhaar Verification'],
    slogan: 'Sabka adhikar, ek hi setu.',
    areaServed: { '@type': 'Country', name: 'India' },
    // The only external property we control. This is what lets search engines
    // tell this Adhikar Setu apart from unrelated projects using the same name.
    sameAs: ['https://github.com/pranayandchaitnyaagarwal-max/Setu'],
    contactPoint: {
      '@type': 'ContactPoint',
      contactType: 'customer support',
      url: `${SITE_URL}/support`,
      availableLanguage: ['en', 'hi'],
      areaServed: 'IN',
    },
    mainEntityOfPage: `${SITE_URL}/about`,
  }
  const webSite = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'Adhikar Setu',
    url: SITE_URL,
    description: 'Welfare governance for every citizen.',
    publisher: { '@id': `${SITE_URL}/#organization` },
    potentialAction: {
      '@type': 'SearchAction',
      target: `${SITE_URL}/communities?group={search_term_string}`,
      'query-input': 'required name=search_term_string',
    },
  }
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(org) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(webSite) }} />
    </>
  )
}

export default function Home() {
  return (
    <main>
      <JsonLd />
      <Hero />
      <WhySetu />
      <SchemeLinks />
      <BentoGrid />
      <PolicyCaseStudies />
      <Oversight />
    </main>
  )
}