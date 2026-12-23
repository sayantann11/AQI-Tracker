import { sitePages } from '@/lib/site-pages';

export const dynamic = 'force-static';

/** Pages left out of the main sitemap. Not named in robots.txt: the IndexNow job sends them to the engines that take part. */
export function GET() {
  const urls = sitePages()
    .filter((p) => !p.main)
    .map((p) => `<url><loc>${p.url}</loc></url>`);
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`,
    { headers: { 'Content-Type': 'application/xml; charset=utf-8' } }
  );
}
