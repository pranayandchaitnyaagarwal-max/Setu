import Link from 'next/link'
import { ArrowRight, Download, FileText, ShieldCheck } from 'lucide-react'

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://sabka-adhikar.vercel.app'

export const metadata = {
  title: 'Aadhaar e-KYC: Download & Verify Your Offline e-KYC XML',
  description:
    'Step-by-step guide to download your Aadhaar Offline e-KYC XML from myAadhaar and verify it. Adhikar Setu checks UIDAI digital signature — tampered files are rejected automatically.',
  keywords: [
    'Aadhaar e-KYC', 'download offline e-KYC XML', 'offlineaadhaar.xml', 'myAadhaar',
    'verify Aadhaar online', 'Aadhaar XML signature', 'UIDAI offline e-KYC',
    'how to get Aadhaar XML',
  ],
  openGraph: {
    title: 'Aadhaar e-KYC: Download & Verify Your Offline e-KYC XML',
    description:
      'Download your Aadhaar Offline e-KYC XML from myAadhaar and verify it safely. The UIDAI digital signature is checked on every upload.',
    url: `${SITE_URL}/aadhaar-ekyc`,
    type: 'website',
    images: [{ url: `${SITE_URL}/og-image.png`, width: 1200, height: 630 }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Aadhaar e-KYC: Download & Verify Your Offline e-KYC XML',
    description: 'Download your Aadhaar Offline e-KYC XML and verify it safely — digital signatures are checked on every upload.',
    images: [`${SITE_URL}/og-image.png`],
  },
  alternates: { canonical: `${SITE_URL}/aadhaar-ekyc` },
}

export default function AadhaarEkycPage() {
  const steps = [
    'Go to myAadhaar — https://myaadhaar.uidai.gov.in',
    'Sign in with your 12-digit Aadhaar number and the OTP sent to your registered mobile.',
    'On the dashboard, click "Download Offline e-KYC" (also called Offline eKYC data).',
    'Set a 4-digit share code (any four digits, keep it safe) and click "Get XML".',
    'Download the generated file — it is named offlineaadhaar.xml.',
    'Upload that exact file on the Adhikar Setu Verify page. Your data never leaves your hands.',
  ]

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'HowTo',
    name: 'How to download and verify your Aadhaar Offline e-KYC XML',
    step: steps.map((s, i) => ({ '@type': 'HowToStep', position: i + 1, text: s })),
  }

  const breadcrumbLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
      { '@type': 'ListItem', position: 2, name: 'Aadhaar e-KYC', item: `${SITE_URL}/aadhaar-ekyc` },
    ],
  }

  return (
    <main className="min-h-screen bg-white pt-24 pb-20 dark:bg-neutral-950">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }} />
      <div className="mx-auto max-w-4xl px-4 sm:px-6">
        <nav aria-label="Breadcrumb" className="mb-4 text-xs text-neutral-400">
          <Link href="/" className="hover:text-neutral-600 dark:hover:text-neutral-200">Home</Link>
          <span className="mx-2">/</span>
          <span>Aadhaar e-KYC</span>
        </nav>

        <header>
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-neutral-500">Identity Verification</p>
          <h1 className="mt-3 text-balance text-3xl font-bold tracking-tight sm:text-5xl">Aadhaar e-KYC: Download &amp; Verify Your XML</h1>
          <p className="mt-4 text-lg text-neutral-600 dark:text-neutral-300">
            Aadhaar Offline e-KYC lets you verify your identity without sharing your full Aadhaar
            number. You download a digitally signed XML and Adhikar Setu verifies UIDAI&apos;s signature.
          </p>
        </header>

        <section className="mt-8 rounded-2xl border border-neutral-200 p-6 dark:border-white/10">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-neutral-950 text-white"><Download size={18} /></span>
            <h2 className="text-xl font-bold">How to get your Offline e-KYC XML</h2>
          </div>
          <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm leading-relaxed text-neutral-700 dark:text-neutral-300">
            {steps.map((s, i) => <li key={i}>{s}</li>)}
          </ol>
        </section>

        <section className="mt-6 rounded-2xl border border-green-200 bg-green-500/5 p-6 dark:border-green-500/20">
          <div className="flex items-start gap-3">
            <ShieldCheck size={22} className="mt-0.5 shrink-0 text-green-600 dark:text-green-400" />
            <div>
              <h2 className="text-lg font-bold text-green-800 dark:text-green-300">Digital signature is checked every time</h2>
              <p className="mt-1 text-sm text-neutral-700 dark:text-neutral-300">
                Adhikar Setu verifies the XML-DSig signature against UIDAI&apos;s official public key.
                If the file has been edited, tampered with or is not a genuine UIDAI document, the
                signature check fails and the file is <b>automatically rejected</b>. You can never
                pass a forged or altered e-KYC file.
              </p>
            </div>
          </div>
        </section>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/verify"><span className="inline-flex items-center gap-2 rounded-full border border-neutral-300 px-5 py-2.5 text-sm font-semibold dark:border-white/20"><FileText size={15} /> Go to Verify page</span></Link>
        </div>
      </div>
    </main>
  )
}
