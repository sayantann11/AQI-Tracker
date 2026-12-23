import {
  DELHI_NCR_STATIONS,
  POPULAR_UNMONITORED_LOCALITIES,
  type StationMetadata,
  type UnmonitoredLocality,
} from './fixtures/delhi-stations';
import { calculateDistanceKm } from './utils/geo';
import { placeSlug } from './places';

/** First part of the address of a city's pages. */
export const CITY_ROUTE: Record<StationMetadata['city'], string> = {
  Delhi: 'delhi',
  Noida: 'noida',
  'Greater Noida': 'greater-noida',
  Gurugram: 'gurugram',
  Ghaziabad: 'ghaziabad',
  Faridabad: 'faridabad',
};

export const stationPath = (s: StationMetadata): string => `/${CITY_ROUTE[s.city]}/${s.slug}`;

export const localityPath = (u: UnmonitoredLocality): string => `/${CITY_ROUTE[u.city]}/${placeSlug(u.name)}`;

/** The Delhi NCR monitor or area at an address: /delhi/nangloi, /noida/noida-sector-18. */
export function placeAt(city: string, slug: string): { station: StationMetadata } | { area: UnmonitoredLocality } | null {
  const station = DELHI_NCR_STATIONS.find((s) => CITY_ROUTE[s.city] === city && s.slug === slug);
  if (station) return { station };
  const area = POPULAR_UNMONITORED_LOCALITIES.find((u) => CITY_ROUTE[u.city] === city && placeSlug(u.name) === slug);
  return area ? { area } : null;
}

/** Page of a monitor from the national feed, found by its position because that feed has its own ids. */
export function monitorPath(m: { city: string; latitude: number; longitude: number }): string | null {
  const known = DELHI_NCR_STATIONS.find(
    (s) => s.city === m.city && calculateDistanceKm(s.latitude, s.longitude, m.latitude, m.longitude) < 0.05
  );
  return known ? stationPath(known) : null;
}

export interface NearStation {
  station: StationMetadata;
  km: number;
  path: string;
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

/** Other localities in the same city, nearest first. */
export function nearbyLocalities(u: UnmonitoredLocality, n = 6): UnmonitoredLocality[] {
  return POPULAR_UNMONITORED_LOCALITIES
    .filter((o) => o.city === u.city && o.name !== u.name)
    .sort(
      (a, b) =>
        calculateDistanceKm(u.latitude, u.longitude, a.latitude, a.longitude) -
        calculateDistanceKm(u.latitude, u.longitude, b.latitude, b.longitude)
    )
    .slice(0, n);
}

/** "Noida Sector 18" stays as is; "Saket" becomes "Saket, Delhi". */
export const placeLabel = (name: string, city: string): string =>
  name.toLowerCase().includes(city.toLowerCase()) ? name : `${name}, ${city}`;

export const localityLabel = (u: UnmonitoredLocality): string => placeLabel(u.name, u.city);
