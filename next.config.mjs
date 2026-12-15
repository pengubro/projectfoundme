/** @type {import('next').NextConfig} */
const securityHeaders = [
  // Always use https
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
  // Nobody can put the site inside a frame (clickjacking)
  { key: 'X-Frame-Options', value: 'DENY' },
  // The browser must trust the file type we send
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  // Don't leak full page addresses to other sites
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  // The site never needs these
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=()' },
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
]

const nextConfig = {
  poweredByHeader: false,
  async headers() {
    return [{ source: '/:path*', headers: securityHeaders }]
  },
}

export default nextConfig
