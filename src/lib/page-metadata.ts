import type { Metadata } from 'next';
import { shareQuery, type ShareTarget } from './places';
import { getSiteUrl } from './site';

/** Title, description, address and share card of a page about one city, monitor or area. */
export function placeMetadata(p: { title: string; description: string; path: string; card: ShareTarget; hidden?: boolean }): Metadata {
  const siteUrl = getSiteUrl();
  const { title, description } = p;
  const url = `${siteUrl}${p.path}`;
  return {
    title,
    description,
    alternates: { canonical: url },
    ...(p.hidden ? { robots: { index: false, follow: true } } : {}),
    openGraph: {
      title,
      description,
      url,
      type: 'website',
      images: [{ url: `${siteUrl}/api/card?${shareQuery(p.card)}&format=og`, width: 1200, height: 630 }],
    },
    twitter: { card: 'summary_large_image', title, description },
  };
}
