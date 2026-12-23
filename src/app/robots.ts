import { MetadataRoute } from 'next';
import { getSiteUrl } from '@/lib/site';

export default function robots(): MetadataRoute.Robots {
  const siteUrl = getSiteUrl();

  return {
    // One group for every crawler: a crawler that finds its own group ignores the general one, so separate
    // groups drift apart. The share images live under /api/ and must stay readable for search results and link previews.
    rules: {
      userAgent: '*',
      allow: ['/', '/api/card', '/api/ranking-card', '/api/year-card'],
      disallow: ['/api/', '/embed/'],
    },
    sitemap: `${siteUrl}/sitemap.xml`,
    host: siteUrl,
  };
}
