import { DELHI_NCR_STATIONS, POPULAR_UNMONITORED_LOCALITIES } from './fixtures/delhi-stations';
import { INDIA_CITIES, OTHER_CITIES, areaSlug } from './fixtures/other-cities';
import { CITY_ROUTE, hasStationNearby, localityPath, stationPath } from './localities';
import { stationSearchName } from './station-label';

export interface PageLink {
  name: string;
  href: string;
}

export interface CityIndex {
  name: string;
  state: string;
  href: string;
  /** Places with their own official station page */
  stations: PageLink[];
  /** Areas estimated from the nearest stations */
  areas: PageLink[];
}

const byName = (a: PageLink, b: PageLink) => a.name.localeCompare(b.name, 'en', { numeric: true });

/** Every live AQI page on the site, grouped by city. Used for the /cities page and site-wide links. */
export function siteIndex(): CityIndex[] {
  const ncr: CityIndex[] = Object.entries(CITY_ROUTE).map(([city, route]) => {
    const stations = DELHI_NCR_STATIONS.filter((s) => s.city === city);
    return {
      name: city,
      state: stations[0].state,
      href: `/${route}`,
      stations: stations.map((s) => ({ name: stationSearchName(s), href: stationPath(s) })).sort(byName),
      areas: POPULAR_UNMONITORED_LOCALITIES
        .filter((u) => u.city === city && hasStationNearby(u))
        .map((u) => ({ name: u.name, href: localityPath(u) }))
        .sort(byName),
    };
  });
  const others: CityIndex[] = OTHER_CITIES.map((c) => ({
    name: c.name,
    state: c.state,
    href: `/${c.key}`,
    stations: [],
    areas: c.areas.map((a) => ({ name: a.name, href: `/${c.key}/${areaSlug(a.name)}` })).sort(byName),
  }));
  return [...ncr, ...others];
}

/** The rest of India's cities with a CPCB station, grouped by state. */
export function indiaByState(): Array<{ state: string; cities: PageLink[] }> {
  const by = new Map<string, PageLink[]>();
  const listed = new Set(Object.values(CITY_ROUTE));
  for (const c of INDIA_CITIES.filter((c) => !listed.has(c.key))) by.set(c.state, [...(by.get(c.state) ?? []), { name: c.name, href: `/${c.key}` }]);
  return [...by.entries()]
    .map(([state, cities]) => ({ state, cities: cities.sort(byName) }))
    .sort((a, b) => a.state.localeCompare(b.state));
}
