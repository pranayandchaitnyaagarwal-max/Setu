import { guides, SITE_URL } from '@/lib/guideData'

export default function sitemap() {
  const now = new Date()
  const pages = [
    { path: '/', changeFrequency: 'weekly', priority: 1.0 },
    { path: '/about', changeFrequency: 'monthly', priority: 0.8 },
    { path: '/welfare-schemes', changeFrequency: 'weekly', priority: 0.9 },
    { path: '/grievance-redressal', changeFrequency: 'weekly', priority: 0.8 },
    { path: '/aadhaar-ekyc', changeFrequency: 'monthly', priority: 0.8 },
    { path: '/communities', changeFrequency: 'weekly', priority: 0.7 },
    { path: '/verify', changeFrequency: 'monthly', priority: 0.7 },
    { path: '/support', changeFrequency: 'monthly', priority: 0.6 },
    { path: '/feedback', changeFrequency: 'monthly', priority: 0.5 },
    { path: '/login', changeFrequency: 'monthly', priority: 0.6 },
  ]
  const schemePages = guides.map((g) => ({
    path: `/scheme/${g.slug}`,
    changeFrequency: 'monthly',
    priority: 0.7,
    lastModified: now,
  }))
  return [
    ...pages.map((p) => ({
      url: `${SITE_URL}${p.path}`,
      lastModified: now,
      changeFrequency: p.changeFrequency,
      priority: p.priority,
    })),
    ...schemePages.map((p) => ({
      url: `${SITE_URL}${p.path}`,
      lastModified: p.lastModified,
      changeFrequency: p.changeFrequency,
      priority: p.priority,
    })),
  ]
}