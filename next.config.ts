import type { NextConfig } from 'next'
const config: NextConfig = {
  devIndicators: false,
  poweredByHeader: false,
  serverExternalPackages: ['mongoose'],
  outputFileTracingExcludes: { '/*': ['./challenges/*/reference/**/*', './.data/**/*'] },
  outputFileTracingIncludes: {
    '/api/*': [
      './challenges/*/starter/**/*',
      './challenges/*/challenge.json',
      './challenges/runner.mjs',
      './challenges/cases.mjs',
    ],
  },
  async headers() {
    return [
      {
        source: '/vs/:path*',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=86400, stale-while-revalidate=604800' },
        ],
      },
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
        ],
      },
      {
        source: '/workspace/:path*',
        headers: [
          { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
          { key: 'Cross-Origin-Embedder-Policy', value: 'require-corp' },
        ],
      },
    ]
  },
}
export default config
