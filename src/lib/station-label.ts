import type { StationMetadata } from './fixtures/delhi-stations';

type Named = Pick<StationMetadata, 'name' | 'searchName' | 'city'>;

/**
 * Station name the way people say and search it, always with its city:
 * "Sector-62, Noida" -> "Noida Sector 62", "Vikas Sadan" (Gurugram) -> "Vikas Sadan Gurugram".
 * Delhi stations keep their own name, because their pages already add "Delhi" separately.
 */
export function stationSearchName(s: Named): string {
  const sector = s.name.match(/^Sector[-\s]?(\w+)(?:,\s*(.+))?$/i);
  if (sector) return `${s.city} Sector ${sector[1].toUpperCase()}`;
  const name = s.searchName ?? s.name;
  return s.city === 'Delhi' || name.toLowerCase().includes(s.city.toLowerCase()) ? name : `${name} ${s.city}`;
}

/** Page title for a station page. The city appears exactly once. */
export function stationTitle(s: Named): string {
  const name = stationSearchName(s);
  return `${name} AQI Today – Live PM2.5 & Air Quality${name.includes(s.city) ? '' : `, ${s.city}`}`;
}
