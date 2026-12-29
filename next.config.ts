import type { NextConfig } from 'next'

const securityHeaders = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  // Confirmation links carry a one-time token in the URL: never leak it to other sites.
  // Not `no-referrer`: it makes forms posted without JavaScript send `Origin: null`, which Next refuses.
  { key: 'Referrer-Policy', value: 'same-origin' },
  // The microphone is for recording yourself on /noi: this site only, and the browser still asks first.
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(self), geolocation=()' },
]

const nextConfig: NextConfig = {
  poweredByHeader: false,
  output: process.env.BUILD_STANDALONE ? 'standalone' : undefined,
  headers: async () => [{ source: '/:path*', headers: securityHeaders }],
}

export default nextConfig
