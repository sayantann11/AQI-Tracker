import { DELHI_NCR_STATIONS, POPULAR_UNMONITORED_LOCALITIES } from './fixtures/delhi-stations';

/** Approximate city centres, used for the city-level hourly forecast. */
export const CITY_CENTERS: Record<string, { name: string; lat: number; lng: number }> = {
  delhi: { name: 'Delhi', lat: 28.6139, lng: 77.209 },
  noida: { name: 'Noida', lat: 28.5355, lng: 77.391 },
  gurugram: { name: 'Gurugram', lat: 28.4595, lng: 77.0266 },
  ghaziabad: { name: 'Ghaziabad', lat: 28.6692, lng: 77.4538 },
  faridabad: { name: 'Faridabad', lat: 28.4089, lng: 77.3178 },
};

export const placeSlug = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** Card / share target. Kept tiny so it can travel in a URL without letting anyone inject numbers. */
export type ShareTarget = { kind: 'station'; id: string } | { kind: 'city'; id: string } | { kind: 'place'; id: string };

export function shareQuery(t: ShareTarget): string {
  return `k=${t.kind}&id=${encodeURIComponent(t.id)}`;
}

export function findStation(id: string) {
  return DELHI_NCR_STATIONS.find((s) => s.id === id);
}

export function findPlace(id: string) {
  return POPULAR_UNMONITORED_LOCALITIES.find((u) => placeSlug(u.name) === id);
}
