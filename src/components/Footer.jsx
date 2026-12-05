'use client'

import Link from 'next/link'
import { useUi } from '@/lib/ui'
import { useRt } from '@/lib/rt'

export default function Footer() {
  const { u } = useUi()
  const tr = useRt()
  return (
    <footer className="border-t border-white/10 bg-neutral-950 pb-10 pt-12 text-center">
      <div className="mx-auto max-w-content px-6">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/logo.webp"
          alt="Sabka Adhikar"
          width={96}
          height={120}
          className="mx-auto mb-5 h-16 w-auto shrink-0"
        />
        <p className="text-sm font-medium text-white/80">
          {u('footerTagline')}
        </p>
        <p className="mt-2 text-xs text-white/40">
          {u('footerSub')}
        </p>
        <nav aria-label="Footer" className="mx-auto mt-6 flex max-w-lg flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-white/50">
          <Link href="/" className="hover:text-white/80">Home</Link>
          <Link href="/about" className="hover:text-white/80">About</Link>
          <Link href="/welfare-schemes" className="hover:text-white/80">Welfare Schemes</Link>
          <Link href="/grievance-redressal" className="hover:text-white/80">Grievance Redressal</Link>
          <Link href="/aadhaar-ekyc" className="hover:text-white/80">Aadhaar e-KYC</Link>
          <Link href="/scheme/pm-kisan" className="hover:text-white/80">PM-KISAN</Link>
          <Link href="/scheme/ayushman-bharat" className="hover:text-white/80">Ayushman Bharat</Link>
          <Link href="/scheme/pds-ration-card" className="hover:text-white/80">Ration (PDS)</Link>
          <Link href="/scheme/pension-schemes" className="hover:text-white/80">Pensions</Link>
          <Link href="/communities" className="hover:text-white/80">Citizen Communities</Link>
          <Link href="/support" className="hover:text-white/80">Support</Link>
          <Link href="/feedback" className="hover:text-white/80">Feedback</Link>
          <Link href="/login" className="hover:text-white/80">Sign In</Link>
          <Link href="/editorial-policy" className="hover:text-white/80">Editorial Policy</Link>
          <Link href="/privacy" className="hover:text-white/80">Privacy</Link>
          <Link href="/terms" className="hover:text-white/80">Terms</Link>
        </nav>
        <p className="mt-6 text-xs text-white/30">
          © {new Date().getFullYear()} {tr('Sabka Adhikar')}. {tr('Built for public good.')}
        </p>
        <p className="mt-3 text-xs font-medium text-white/50">
          Created by Dhairyash Singh, Pranay Agarwal &amp; Avyan Tejas
        </p>
      </div>
    </footer>
  )
}
