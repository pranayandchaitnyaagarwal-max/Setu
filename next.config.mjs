/** @type {import('next').NextConfig} */
const CANONICAL_HOST = 'sabkaadhikar.com'
const CANONICAL_ORIGIN = `https://${CANONICAL_HOST}`

// Hosts that used to serve this app and must now 301 to the canonical origin.
const LEGACY_HOSTS = ['sabka-adhikar.vercel.app', 'www.sabkaadhikar.com']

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
