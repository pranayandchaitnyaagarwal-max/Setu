// Single source of truth for the canonical origin and product name.
//
// The retired *.vercel.app host is treated as unset. If the dashboard still
// holds an old NEXT_PUBLIC_SITE_URL from before the move to sabkaadhikar.com,
// canonicals, the sitemap, robots and share images must not silently point at
// the wrong host.
const FALLBACK = 'https://sabkaadhikar.com'
const LEGACY_HOST = /(^|\.)sabka-adhikar\.vercel\.app$/i

function resolveSiteUrl() {
  const raw = (process.env.NEXT_PUBLIC_SITE_URL || '').trim()
  if (!raw) return FALLBACK
  try {
    const url = new URL(raw)
    if (LEGACY_HOST.test(url.hostname)) return FALLBACK
    return `${url.protocol}//${url.host}`
  } catch {
    return FALLBACK
  }
}

export const SITE_URL = resolveSiteUrl()
export const SITE_NAME = 'Sabka Adhikar'
