import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { LocalityEstimatePage } from '@/components/LocalityEstimatePage';
import { OtherAreaPage } from '@/components/OtherAreaPage';
import { StationPage } from '@/components/StationPage';
import { areaSlug, findAreaInCity } from '@/lib/fixtures/other-cities';
import { hasStationNearby, localityLabel, localityPath, placeAt, placeLabel, stationPath } from '@/lib/localities';
import { placeMetadata } from '@/lib/page-metadata';
import { placeSlug } from '@/lib/places';
import { otherAreaHasNoStation } from '@/lib/server/area-live';
import { stationSearchName, stationTitle } from '@/lib/station-label';

/** Rendered per request from the newest copy of the feed, never an old saved page. */
export const dynamic = 'force-dynamic';

interface Props {
  params: { city: string; locality: string };
}

/** A monitor or area of Delhi NCR, or an area of another city */
function find({ params }: Props) {
  const [city, slug] = [params.city.toLowerCase(), params.locality.toLowerCase()];
  return placeAt(city, slug) ?? findAreaInCity(city, slug);
}

const areaDescription = (name: string, label: string) =>
  `${name} AQI today, estimated from the nearest official CPCB stations. Live PM2.5, cigarette meter, health advice and the best time to open windows in ${label}.`;

export async function generateMetadata(props: Props): Promise<Metadata> {
  const hit = find(props);
  if (!hit) return {};
  if ('station' in hit) {
    const { station } = hit;
    const place = placeLabel(stationSearchName(station), station.city);
    return placeMetadata({
      title: stationTitle(station),
      description: `Live AQI from the official ${station.agency} monitor at ${place}: PM2.5 and PM10 now, tomorrow's AQI, the 10-day forecast, the cleanest hours of the day and how 2026 went.`,
      path: stationPath(station),
      card: { kind: 'station', id: station.id },
    });
  }
  if ('city' in hit) {
    const { city, area } = hit;
    const label = `${area.name}, ${city.name}`;
    return placeMetadata({
      title: `${label} AQI Today – Live PM2.5 & Air Quality`,
      description: areaDescription(area.name, label),
      path: `/${city.key}/${areaSlug(area.name)}`,
      card: { kind: 'place', id: areaSlug(area.name) },
      // An area with no live station within 15 km has nothing of its own to show, so search engines skip it
      hidden: await otherAreaHasNoStation(area.latitude, area.longitude).catch(() => false),
    });
  }
  const label = localityLabel(hit.area);
  return placeMetadata({
    title: `${label} AQI Today – Live PM2.5 & Air Quality`,
    description: areaDescription(hit.area.name, label),
    path: localityPath(hit.area),
    card: { kind: 'place', id: placeSlug(hit.area.name) },
    hidden: !hasStationNearby(hit.area),
  });
}

export default function PlacePage(props: Props) {
  const hit = find(props);
  if (!hit) notFound();
  if ('station' in hit) return <StationPage station={hit.station} />;
  if ('city' in hit) return <OtherAreaPage city={hit.city} area={hit.area} />;
  return <LocalityEstimatePage locality={hit.area} />;
}
