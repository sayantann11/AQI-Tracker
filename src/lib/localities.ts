import type { Metadata } from 'next';
import {
  DELHI_NCR_STATIONS,
  POPULAR_UNMONITORED_LOCALITIES,
  type StationMetadata,
  type UnmonitoredLocality,
} from './fixtures/delhi-stations';
import { calculateDistanceKm } from './utils/geo';
import { placeSlug, shareQuery } from './places';
import { getSiteUrl } from './site';

/** Cities that have their own /<city>/<locality> route. */
export const CITY_ROUTE: Partial<Record<StationMetadata['city'], string>> = {
  Delhi: 'delhi',
  Noida: 'noida',
  Gurugram: 'gurugram',
  Ghaziabad: 'ghaziabad',
  Faridabad: 'faridabad',
};

export function stationPath(s: StationMetadata): string | null {
  const route = CITY_ROUTE[s.city];
  return route ? `/${route}/${s.slug}` : null;
}

export function localityPath(u: UnmonitoredLocality): string | null {
  const route = CITY_ROUTE[u.city];
  return route ? `/${route}/${placeSlug(u.name)}` : null;
}

export function findLocality(city: UnmonitoredLocality['city'], slug: string): UnmonitoredLocality | undefined {
  return POPULAR_UNMONITORED_LOCALITIES.find((u) => u.city === city && placeSlug(u.name) === slug);
}

/** Every unmonitored locality that has a page. */
export function routedLocalities(): UnmonitoredLocality[] {
  return POPULAR_UNMONITORED_LOCALITIES.filter((u) => CITY_ROUTE[u.city]);
}

export interface NearStation {
  station: StationMetadata;
  km: number;
  path: string | null;
}

/** Closest official stations to a point, nearest first. */
export function nearestStations(lat: number, lng: number, n = 3): NearStation[] {
  return DELHI_NCR_STATIONS.map((station) => ({
    station,
    km: calculateDistanceKm(lat, lng, station.latitude, station.longitude),
    path: stationPath(station),
  }))
    .sort((a, b) => a.km - b.km)
    .slice(0, n);
}

/** Estimates only use stations within this distance. */
export const ESTIMATE_RADIUS_KM = 15;

/**
 * True when at least one official station is close enough to estimate this area. An area without
 * one has nothing of its own to show, so it is kept out of search results and the sitemap.
 */
export function hasStationNearby(u: UnmonitoredLocality): boolean {
  const [n] = nearestStations(u.latitude, u.longitude, 1);
  return !!n && n.km <= ESTIMATE_RADIUS_KM;
}

/** Other localities with pages in the same city, nearest first. */
export function nearbyLocalities(u: UnmonitoredLocality, n = 6): UnmonitoredLocality[] {
  return routedLocalities()
    .filter((o) => o.city === u.city && o.name !== u.name)
    .sort(
      (a, b) =>
        calculateDistanceKm(u.latitude, u.longitude, a.latitude, a.longitude) -
        calculateDistanceKm(u.latitude, u.longitude, b.latitude, b.longitude)
    )
    .slice(0, n);
}

/** "Noida Sector 18" stays as is; "Saket" becomes "Saket, Delhi" for titles. */
export function localityLabel(u: UnmonitoredLocality): string {
  return u.name.toLowerCase().includes(u.city.toLowerCase()) ? u.name : `${u.name}, ${u.city}`;
}

export function localityMetadata(u: UnmonitoredLocality): Metadata {
  const siteUrl = getSiteUrl();
  const slug = placeSlug(u.name);
  const label = localityLabel(u);
  const title = `${label} AQI Today – Live PM2.5 & Air Quality`;
  const description = `${u.name} AQI today, estimated from the nearest official CPCB stations. Live PM2.5, cigarette meter, health advice and the best time to open windows in ${label}.`;
  const url = `${siteUrl}${localityPath(u)}`;
  return {
    title,
    description,
    alternates: { canonical: url },
    ...(hasStationNearby(u) ? {} : { robots: { index: false, follow: true } }),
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
