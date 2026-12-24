import 'server-only';
import type { StationMeasurement } from '@/types/aqi';
import { DELHI_NCR_STATIONS, POPULAR_UNMONITORED_LOCALITIES } from '../fixtures/delhi-stations';
import { CITY_ROUTE, localityPath, stationPath } from '../localities';
import { stationSearchName } from '../station-label';
import { placeSlug } from '../places';
import { isActive } from '../aqi/board';
import { estimateFromNeighbors } from '../aqi/neighbors';
import { sortAreaRows, type CityAreaRow } from '../aqi/city-areas';
import { getLatestData } from './live';

/**
 * Every monitor and every other area we have a page for in one Delhi NCR city, with its AQI right now.
 * Still lists every place, without numbers, when the feed can't be read. Never throws.
 */
export async function getCityAreaRows(cityKey: string): Promise<CityAreaRow[]> {
  const data = await getLatestData().catch(() => null);
  const live: StationMeasurement[] = (data?.stations ?? []).filter(isActive);
  const byId = new Map(live.map((s) => [s.id, s]));

  const monitors = DELHI_NCR_STATIONS.filter((s) => CITY_ROUTE[s.city] === cityKey).map((meta): CityAreaRow => {
    const s = byId.get(meta.id);
    return {
      key: meta.id,
      label: stationSearchName(meta),
      href: stationPath(meta),
      measured: true,
      aqi: s?.aqi ?? null,
      category: s ? s.category.label : null,
      color: s ? s.category.textColor : null,
      pm25: s?.pollutants?.pm25?.value ?? null,
      updated: s?.lastUpdated ?? null,
    };
  });

  const areas = POPULAR_UNMONITORED_LOCALITIES.filter((u) => CITY_ROUTE[u.city] === cityKey).map((u): CityAreaRow => {
    const est = estimateFromNeighbors(
      { id: `est-${u.name}`, name: u.name, city: u.city, state: 'India', latitude: u.latitude, longitude: u.longitude },
      live
    );
    const known = est !== null && est.aqi !== null;
    return {
      key: placeSlug(u.name),
      label: u.name,
      href: localityPath(u),
      measured: false,
      aqi: known ? est.aqi : null,
      category: known ? est.category.label : null,
      color: known ? est.category.textColor : null,
      pm25: null,
      updated: null,
    };
  });

  return sortAreaRows([...monitors, ...areas]);
}
