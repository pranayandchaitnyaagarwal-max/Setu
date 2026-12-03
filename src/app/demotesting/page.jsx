import DemoAccountBoot from '@/components/DemoAccountBoot'

export const dynamic = 'force-dynamic'

export const metadata = {
  title: 'Demo Account | Adhikar Setu',
  description:
    'Open a fully provisioned Adhikar Setu demo account: grievances, communities, Aadhaar e-KYC, welfare schemes and the oversight portal.',
  robots: { index: false, follow: false },
}

// Visiting this route provisions and signs in the single shared demo account.
// It is deliberately unlinked and blocked from search engines.
export default function DemotestingPage() {
  return <DemoAccountBoot />
}
