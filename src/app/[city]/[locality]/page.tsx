import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { OtherAreaPage } from '@/components/OtherAreaPage';
import { findAreaInCity, areaSlug } from '@/lib/fixtures/other-cities';
import { shareQuery } from '@/lib/places';
import { getSiteUrl } from '@/lib/site';

/** Rendered per request from the current 10-minute feed window, never an old saved page. */
export const dynamic = 'force-dynamic';

interface Props {
  params: { city: string; locality: string };
}

/** Generated on first request, like the other locality routes, so pages are never built from empty data. */
export async function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const hit = findAreaInCity(params.city.toLowerCase(), params.locality.toLowerCase());
  if (!hit) return {};
  const { city, area } = hit;
  const siteUrl = getSiteUrl();
  const slug = areaSlug(area.name);
  const title = `${area.name}, ${city.name} AQI Today – Live PM2.5 & Air Quality`;
  const description = `${area.name} AQI today, estimated from the nearest official CPCB stations. Live PM2.5, cigarette meter, health advice and the best time to open windows in ${area.name}, ${city.name}.`;
  const url = `${siteUrl}/${city.key}/${slug}`;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      url,
      type: 'website',
      images: [{ url: `${siteUrl}/api/card?${shareQuery({ kind: 'place', id: slug })}&format=og`, width: 1200, height: 630 }],
    },
    twitter: { card: 'summary_large_image', title, description },
  };
}

export default function CityAreaPage({ params }: Props) {
  const hit = findAreaInCity(params.city.toLowerCase(), params.locality.toLowerCase());
  if (!hit) notFound();
  return <OtherAreaPage city={hit.city} area={hit.area} />;
}
