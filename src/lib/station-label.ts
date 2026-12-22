import type { StationMetadata } from './fixtures/delhi-stations';

/**
 * Station name the way people say and search it, always with its city:
 * "Sector-62, Noida" -> "Noida Sector 62", "Vikas Sadan" (Gurugram) -> "Vikas Sadan Gurugram".
 * Delhi stations keep their own name, because their pages already add "Delhi" separately.
 */
export function stationSearchName(s: Pick<StationMetadata, 'name' | 'city'>): string {
  const sector = s.name.match(/^Sector[-\s]?(\w+)(?:,\s*(.+))?$/i);
  if (sector) return `${s.city} Sector ${sector[1].toUpperCase()}`;
  if (s.city === 'Delhi') return s.name;
  return s.name.toLowerCase().includes(s.city.toLowerCase()) ? s.name : `${s.name} ${s.city}`;
}

/** Page title for a station page. The city appears exactly once. */
export function stationTitle(s: Pick<StationMetadata, 'name' | 'city'>): string {
  const name = stationSearchName(s);
  return `${name} AQI Today – Live PM2.5 & Air Quality${s.city === 'Delhi' ? ', Delhi' : ''}`;
}
