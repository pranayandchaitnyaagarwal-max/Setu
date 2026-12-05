import { SITE_URL } from '@/lib/siteUrl'
import './globals.css'
import Providers from '@/components/Providers'
import Navbar from '@/components/Navbar'
import Footer from '@/components/Footer'
import DashboardSidebarHost from '@/components/DashboardSidebarHost'
import AnalyticsBeacon from '@/components/AnalyticsBeacon'
import SupportChat from '@/components/SupportChat'

const SITE_NAME = 'Sabka Adhikar'

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  interactiveWidget: 'resizes-content',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#0a0a0a' },
  ],
}

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'Sabka Adhikar — Welfare Governance. Every Citizen. Every Right.',
    template: `%s | ${SITE_NAME}`,
  },
  description:
    'Sabka Adhikar is a secure, multilingual, citizen-first digital platform for welfare governance. Report grievances, verify documents (Aadhaar), check welfare schemes, and get community help — all in your own language. Sabka adhikar, ek hi setu.',
  keywords: [
    'Sabka Adhikar', 'welfare governance India', 'government scheme India',
    'grievance redressal', 'Aadhaar verification', 'welfare eligibility check',
    'citizen services app', 'PM scheme', 'direct benefit transfer', 'PDS ration card',
    'pension scheme', 'rural development', 'welfare app India', 'setu app',
  ],
  authors: [{ name: 'Sabka Adhikar Team' }],
  creator: 'Dhairyash Singh, Avyan Tejas & Pranay Agarwal',
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    siteName: SITE_NAME,
    title: 'Sabka Adhikar — Welfare Governance. Every Citizen. Every Right.',
    description:
      'Report grievances, verify documents, and access welfare schemes in your own language. Sabka adhikar, ek hi setu.',
    url: SITE_URL,
    images: [{ url: `${SITE_URL}/og-image.png`, width: 1200, height: 630, alt: 'Sabka Adhikar — Welfare Governance for every citizen' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Sabka Adhikar — Welfare Governance. Every Citizen. Every Right.',
    description:
      'Report grievances, verify documents, and access welfare schemes in your own language. Sabka adhikar, ek hi setu.',
    images: [`${SITE_URL}/og-image.png`],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1, 'max-video-preview': -1 },
  },
  alternates: { canonical: SITE_URL },
  icons: {
    icon: '/favicon.png',
    apple: '/apple-touch-icon.png',
    shortcut: '/favicon.ico',
  },
  manifest: '/site.webmanifest',
  verification: {
    google: 'google2db463375b3c9b9d',
  },
}

const themeScript = `(function(){try{var t=localStorage.getItem('setu-theme');if(t==='dark'){document.documentElement.classList.add('dark');}}catch(e){}})();`

const langScript = `(function(){try{var l=localStorage.getItem('setu-lang');if(l&&l!=='en'){document.documentElement.lang=l;document.documentElement.classList.add('font-indic');}}catch(e){}})();`

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <script dangerouslySetInnerHTML={{ __html: langScript }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* Hero globe assets: start downloading before hydration so the Earth
            appears as soon as the page is interactive. */}
        <link rel="preconnect" href="https://api.getlayers.ai" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://www.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="preload"
          as="fetch"
          href="https://api.getlayers.ai/storage/v1/object/public/public/assets/ascend-d9857ad1f2/planet.glb"
          crossOrigin="anonymous"
        />
        <link
          rel="preload"
          as="fetch"
          href="https://api.getlayers.ai/storage/v1/object/public/public/assets/ascend-d9857ad1f2/planet-lights.glb"
          crossOrigin="anonymous"
        />
        <link
          rel="preload"
          as="image"
          href="https://api.getlayers.ai/storage/v1/object/public/public/assets/ascend-d9857ad1f2/planet-clouds.png"
        />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Noto+Sans+Arabic:wght@400;600;700&family=Noto+Sans+Bengali:wght@400;600;700&family=Noto+Sans+Devanagari:wght@400;600;700&family=Noto+Sans+Gujarati:wght@400;600;700&family=Noto+Sans+Gurmukhi:wght@400;600;700&family=Noto+Sans+Kannada:wght@400;600;700&family=Noto+Sans+Malayalam:wght@400;600;700&family=Noto+Sans+Oriya:wght@400;600;700&family=Noto+Sans+Tamil:wght@400;600;700&family=Noto+Sans+Telugu:wght@400;600;700&family=Noto+Sans+Tibetan:wght@400;600;700&display=swap"
          media="all"
        />
        <noscript>
          <link
            rel="stylesheet"
            href="https://fonts.googleapis.com/css2?family=Noto+Sans+Arabic:wght@400;600;700&family=Noto+Sans+Bengali:wght@400;600;700&family=Noto+Sans+Devanagari:wght@400;600;700&family=Noto+Sans+Gujarati:wght@400;600;700&family=Noto+Sans+Gurmukhi:wght@400;600;700&family=Noto+Sans+Kannada:wght@400;600;700&family=Noto+Sans+Malayalam:wght@400;600;700&family=Noto+Sans+Oriya:wght@400;600;700&family=Noto+Sans+Tamil:wght@400;600;700&family=Noto+Sans+Telugu:wght@400;600;700&family=Noto+Sans+Tibetan:wght@400;600;700&display=swap"
          />
        </noscript>
        <script
          dangerouslySetInnerHTML={{
            __html: `if ('serviceWorker' in navigator && ${JSON.stringify(process.env.NODE_ENV === 'production')}) { window.addEventListener('load', function () { navigator.serviceWorker.register('/sw.js').catch(function () {}); }); }`,
          }}
        />
      </head>
      <body className="min-h-svh bg-white text-neutral-950 antialiased dark:bg-neutral-950 dark:text-neutral-50">
        <Providers>
          <Navbar />
          <AnalyticsBeacon />
          {children}
          <DashboardSidebarHost />
          <SupportChat />
        </Providers>
        <Footer />
      </body>
    </html>
  )
}