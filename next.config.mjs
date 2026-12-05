/** @type {import('next').NextConfig} */
const CANONICAL_HOST = 'sabkaadhikar.com'
const CANONICAL_ORIGIN = `https://${CANONICAL_HOST}`

// Hosts that must 301 to the canonical origin.
//
// Every hostname that has ever served this app is listed, so search engines
// consolidate their signals onto sabkaadhikar.com instead of indexing an old
// URL as a separate site. Deployment-specific preview URLs are left alone.
const LEGACY_HOSTS = [
  'www.sabkaadhikar.com',
  'sabka-adhikar.vercel.app',
  'setu-liard.vercel.app',
  'welfare-next-app.vercel.app',
  'adhikar-setu-pranayandchaitnyaagarwal-2775s-projects.vercel.app',
]

const nextConfig = {
  reactStrictMode: true,
  async headers() {
    return [
      {
        // Security headers for every response.
        source: '/(.*)',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=63072000; includeSubDomains; preload',
          },
        ],
      },
    ]
  },
  async redirects() {
    return LEGACY_HOSTS.map((host) => ({
      source: '/:path*',
      has: [{ type: 'host', value: host }],
      destination: `${CANONICAL_ORIGIN}/:path*`,
      permanent: true,
    }))
  },
}

export default nextConfig
