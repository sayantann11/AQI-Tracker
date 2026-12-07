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
  experimental: { cpus: 1 },
  // The /embed/* widget pages are meant to be framed by other sites.
  ...(isStaticExport
    ? {}
    : {
        async headers() {
          return [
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
