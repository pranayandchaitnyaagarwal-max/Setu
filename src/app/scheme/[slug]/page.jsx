import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowRight, BadgeCheck, Landmark, ShieldCheck, Sparkles } from 'lucide-react'
import { guides, relatedGuides, SITE_URL, CONTENT_UPDATED } from '@/lib/guideData'

export const dynamicParams = false

export function generateStaticParams() {
  return guides.map((g) => ({ slug: g.slug }))
}

export async function generateMetadata({ params }) {
  const guide = guides.find((g) => g.slug === params.slug)
  if (!guide) return {}
  // metaTitle/metaDescription are written to fit search-result limits; the
  // longer `title`/`description` stay on the page as the H1 and intro.
  const title = guide.metaTitle || guide.title
  const description = guide.metaDescription || guide.description
  return {
    title,
    description,
    keywords: guide.keywords,
    alternates: { canonical: `${SITE_URL}/scheme/${guide.slug}` },
    openGraph: {
      title,
      description,
      url: `${SITE_URL}/scheme/${guide.slug}`,
      type: 'article',
      publishedTime: `${CONTENT_UPDATED}T00:00:00.000Z`,
      modifiedTime: `${CONTENT_UPDATED}T00:00:00.000Z`,
      images: [{ url: `${SITE_URL}/og-image.png`, width: 1200, height: 630 }],
    },
  }
}

export default function SchemeGuidePage({ params }) {
  const guide = guides.find((g) => g.slug === params.slug)
  if (!guide) return notFound()

  const faqLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: guide.faq.map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a },
    })),
  }

  const breadcrumbLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
      { '@type': 'ListItem', position: 2, name: 'Welfare Schemes', item: `${SITE_URL}/welfare-schemes` },
      { '@type': 'ListItem', position: 3, name: guide.name, item: `${SITE_URL}/scheme/${guide.slug}` },
    ],
  }

  const articleLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: guide.metaTitle || guide.title,
    description: guide.metaDescription || guide.description,
    datePublished: `${CONTENT_UPDATED}T00:00:00.000Z`,
    dateModified: `${CONTENT_UPDATED}T00:00:00.000Z`,
    inLanguage: 'en-IN',
    mainEntityOfPage: { '@type': 'WebPage', '@id': `${SITE_URL}/scheme/${guide.slug}` },
    author: {
      '@type': 'Organization',
      name: 'Sabka Adhikar',
      url: SITE_URL,
    },
    publisher: {
      '@type': 'Organization',
      name: 'Sabka Adhikar',
      url: SITE_URL,
      logo: { '@type': 'ImageObject', url: `${SITE_URL}/logo.png` },
    },
    isAccessibleForFree: true,
  }

  const others = relatedGuides.filter((g) => g.slug !== guide.slug)

  return (
    <main className="min-h-screen bg-white pt-24 pb-20 dark:bg-neutral-950">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(articleLd) }} />
      <div className="mx-auto max-w-4xl px-4 sm:px-6">
        <nav aria-label="Breadcrumb" className="mb-4 text-xs text-neutral-400">
          <Link href="/" className="hover:text-neutral-600 dark:hover:text-neutral-200">Home</Link>
          <span className="mx-2">/</span>
          <Link href="/welfare-schemes" className="hover:text-neutral-600 dark:hover:text-neutral-200">Welfare Schemes</Link>
          <span className="mx-2">/</span>
          <span>{guide.name}</span>
        </nav>

        <header>
          <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.22em] text-neutral-500">
            <Landmark size={14} /> {guide.category}
          </p>
          <h1 className="mt-3 text-balance text-3xl font-bold tracking-tight sm:text-5xl">
            {guide.title}
          </h1>
          <p className="mt-4 text-lg text-neutral-600 dark:text-neutral-300">
            {guide.intro}
          </p>
          <p className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-neutral-500">
            <span>
              Last reviewed{' '}
              <time dateTime={CONTENT_UPDATED}>
                {new Date(CONTENT_UPDATED).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}
              </time>
            </span>
            <span aria-hidden="true">·</span>
            <Link href="/editorial-policy" className="underline hover:text-neutral-700 dark:hover:text-neutral-200">
              How we check our guides
            </Link>
          </p>
        </header>

        <div className="mt-8 space-y-6">
          {guide.sections.map((s) => (
            <section key={s.h} className="rounded-2xl border border-neutral-200 p-6 dark:border-white/10">
              <h2 className="text-xl font-bold">{s.h}</h2>
              <p className="mt-2 text-[15px] leading-relaxed text-neutral-600 dark:text-neutral-300">{s.p}</p>
            </section>
          ))}
        </div>

        <section className="mt-10">
          <h2 className="text-2xl font-bold">Frequently asked questions</h2>
          <div className="mt-4 space-y-4">
            {guide.faq.map((f) => (
              <details key={f.q} className="group rounded-2xl border border-neutral-200 p-5 dark:border-white/10">
                <summary className="cursor-pointer font-semibold">{f.q}</summary>
                <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-300">{f.a}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="mt-10 rounded-2xl bg-neutral-950 p-6 text-white dark:border dark:border-white/10">
          <h2 className="text-xl font-bold">Facing a problem with {guide.name}?</h2>
          <p className="mt-2 text-sm text-white/80">
            Report the issue on Sabka Adhikar — get a tracking ID, AI help and community support, all in your own language.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link href="/grievance-redressal"><span className="inline-flex items-center gap-2 rounded-full border border-white/30 px-5 py-2.5 text-sm font-semibold">How grievances work <ArrowRight size={15} /></span></Link>
          </div>
        </section>

        <section className="mt-10">
          <h2 className="text-2xl font-bold">Related welfare scheme guides</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {others.map((g) => (
              <Link key={g.slug} href={`/scheme/${g.slug}`} className="group rounded-2xl border border-neutral-200 p-5 transition-colors hover:border-neutral-400 dark:border-white/10 dark:hover:border-white/30">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold group-hover:underline">{g.name}</h3>
                  <span className="rounded-full bg-neutral-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-neutral-500 dark:bg-white/10">{g.tag}</span>
                </div>
                <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-300">{g.intro.slice(0, 110)}…</p>
              </Link>
            ))}
          </div>
        </section>

        <section className="mt-10">
          <h2 className="text-2xl font-bold">How Sabka Adhikar helps</h2>
          <div className="mt-4 space-y-3">
            {[
              { icon: BadgeCheck, t: 'Verify identity safely', d: 'Upload your official Offline e-KYC Aadhaar XML. The UIDAI digital signature is verified every time.' },
              { icon: Sparkles, t: 'Report & get AI help', d: 'Type your problem in your own language and AI categorises it and links you to a relevant community.' },
              { icon: ShieldCheck, t: 'Community support', d: 'Peer Connect lets you discuss issues with fellow citizens and authorities in public communities.' },
            ].map((f) => (
              <div key={f.t} className="flex items-start gap-3 rounded-2xl bg-neutral-50 p-4 dark:bg-white/5">
                <f.icon size={20} className="mt-0.5 shrink-0 text-neutral-700 dark:text-neutral-200" />
                <div>
                  <p className="font-semibold">{f.t}</p>
                  <p className="text-sm text-neutral-600 dark:text-neutral-300">{f.d}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </main>
  )
}