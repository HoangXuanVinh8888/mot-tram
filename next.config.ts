import type { NextConfig } from 'next'

const securityHeaders = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  // Confirmation links carry a one-time token in the URL: never leak it to other sites.
  // Not `no-referrer`: it makes forms posted without JavaScript send `Origin: null`, which Next refuses.
  { key: 'Referrer-Policy', value: 'same-origin' },
  // Browsers ignore this one over plain HTTP, so local use is not affected.
  { key: 'Strict-Transport-Security', value: 'max-age=31536000' },
  { key: 'Content-Security-Policy', value: "frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'" },
  // The microphone is for recording yourself on /noi: this site only, and the browser still asks first.
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(self), geolocation=()' },
]

const nextConfig: NextConfig = {
  poweredByHeader: false,
  output: process.env.BUILD_STANDALONE ? 'standalone' : undefined,
  // Read by name at run time, so the build cannot see that they are needed.
  outputFileTracingIncludes: { '/viet-chu-han/net/\\[char\\]': ['./node_modules/hanzi-writer-data/*.json'] },
  headers: async () => [{ source: '/:path*', headers: securityHeaders }],
}

export default nextConfig
