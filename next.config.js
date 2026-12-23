/** @type {import('next').NextConfig} */
const isStaticExport = process.env.STATIC_EXPORT === 'true';

const nextConfig = {
  output: isStaticExport ? 'export' : undefined,
  images: {
    unoptimized: isStaticExport,
  },
  reactStrictMode: true,
  poweredByHeader: false,
  // One static-generation worker: every prerendered page then shares one in-memory AQI fetch,
  // instead of each worker hitting data.gov.in (which rate-limits with HTTP 429).
  // The CAMS file reader loads its .wasm file from its own package folder, so it must not be bundled.
  experimental: { cpus: 1, serverComponentsExternalPackages: ['@openmeteo/file-reader', '@openmeteo/file-format-wasm'] },
  // The /embed/* widget pages are meant to be framed by other sites.
  ...(isStaticExport
    ? {}
    : {
        async headers() {
          return [
            {
              // The live pages are the same for everyone, so Vercel's CDN answers repeat visits: up to 10 minutes from
              // its copy, and 10 more while it fetches the next one. The browser swaps in newer readings (LiveAQIFresh).
              source: '/((?!api/|_next/|.*\\.).*)',
              headers: [{ key: 'Vercel-CDN-Cache-Control', value: 'max-age=600, stale-while-revalidate=600' }],
            },
            {
              source: '/embed/:kind/:id',
              headers: [
                { key: 'Content-Security-Policy', value: 'frame-ancestors *' },
                { key: 'X-Robots-Tag', value: 'noindex' },
              ],
            },
          ];
        },
      }),
};

module.exports = nextConfig;
