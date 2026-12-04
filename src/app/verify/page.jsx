import { SITE_URL } from '@/lib/siteUrl'
import { redirect } from 'next/navigation'
import VerifyFlow from '@/components/VerifyFlow'

export const dynamic = 'force-dynamic'

export const metadata = {
  title: 'Verify Your Aadhaar & Documents',
  description:
    'Securely verify your Aadhaar and identity documents on Sabka Adhikar to unlock welfare schemes, grievance redressal and direct benefit transfers.',
  alternates: { canonical: `${SITE_URL}/verify` },
  robots: { index: false, follow: true },
}

export default async function VerifyPage() {
  // Auth handled by middleware
  return (
    <main className="flex min-h-screen items-center justify-center pt-16 pb-24">
      <div className="section-shell">
        <VerifyFlow />
      </div>
    </main>
  )
}