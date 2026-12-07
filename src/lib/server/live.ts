import 'server-only';
import { unstable_cache } from 'next/cache';
import type { AQIApiResponse, AQICategoryInfo, StationMeasurement } from '@/types/aqi';
import { AQIDataManager } from '../providers/manager';
import { estimateFromNeighbors } from '../aqi/neighbors';
import { getAQICategory } from '../aqi/category';
import { fetchHourlyPm25 } from '../providers/forecast';
import type { HourlyPoint } from '../aqi/exposure';
import { CITY_CENTERS, findStation, findPlace } from '../places';
import { getCityBoard, getOtherStations } from './cities';
import { OTHER_CITY_BY_KEY, findOtherArea, type OtherCity, type OtherArea } from '../fixtures/other-cities';
import { isActive } from '../aqi/board';

/** What a server-rendered page needs to show the live number and the viral widgets. */
export interface AQISnapshot {
  name: string;
  city: string;
  aqi: number;
  category: AQICategoryInfo;
  pm25: number | null;
  isEstimate: boolean;
  /** e.g. "Official DPCC station reading" or "Estimated from 3 nearby stations" */
  basis: string;
  updated: string;
  lat: number;
  lng: number;
  forecast: HourlyPoint[];
}

/**
 * Latest merged AQI data, cached in the Next.js data cache for 10 minutes so ISR pages
 * stay static on Vercel. Throws when there is no live data so an empty result is never cached.
 */
const getLatestCached = unstable_cache(
  async (): Promise<AQIApiResponse> => {
    const data = await new AQIDataManager().getLatestAQI(false, false);
    const measured = data.stations.filter((s) => s.aqi !== null && !s.isEstimate);
    if (!data.success || measured.length === 0) throw new Error('NO_LIVE_DATA');
    return data;
  },
  ['aqi-latest-v1'],
  { revalidate: 600 }
);

async function latest(): Promise<AQIApiResponse | null> {
  try {
    return await getLatestCached();
  } catch {
    return null;
  }
}

const pm25Of = (s: StationMeasurement) => s.pollutants?.pm25?.value ?? null;

export async function getStationSnapshot(stationId: string): Promise<AQISnapshot | null> {
  const data = await latest();
  const s = data?.stations.find((x) => x.id === stationId);
  if (!s || s.aqi === null) return null;
  const forecast = await fetchHourlyPm25(s.latitude, s.longitude);
  return {
    name: s.name.replace(/ \((estimated|model estimate)\)$/, ''),
    city: s.city,
    aqi: s.aqi,
    category: s.category,
    pm25: pm25Of(s),
    isEstimate: !!s.isEstimate,
    basis: s.isEstimate
      ? 'Station offline right now, estimated from nearby stations'
      : `Official ${s.agency ?? 'CPCB'} station reading`,
    updated: s.lastUpdated,
    lat: s.latitude,
    lng: s.longitude,
    forecast,
  };
}

/** Localities without a station: distance-weighted estimate from up to 3 live stations within 15 km. */
export async function getPointSnapshot(name: string, city: string, lat: number, lng: number): Promise<AQISnapshot | null> {
  const data = await latest();
  if (!data) return null;
  const real = data.stations.filter((s) => s.aqi !== null && !s.isEstimate && s.freshnessStatus !== 'stale');
  const est = estimateFromNeighbors({ id: `est-${name}`, name, city, state: 'India', latitude: lat, longitude: lng }, real);
  if (!est || est.aqi === null) return null;
  const forecast = await fetchHourlyPm25(lat, lng);
  return {
    name,
    city,
    aqi: est.aqi,
    category: est.category,
    pm25: pm25Of(est),
    isEstimate: true,
    basis: 'No station here, estimated from the nearest official stations',
    updated: est.lastUpdated,
    lat,
    lng,
    forecast,
  };
}

/** City average of fresh, measured stations (same rule as the rest of the site). */
export async function getCitySnapshot(city: string, lat: number, lng: number): Promise<AQISnapshot | null> {
  const data = await latest();
  const c = data?.cities.find((x) => x.city.toLowerCase() === city.toLowerCase());
  if (!c || c.avgAqi === null) return null;
  const active = data!.stations.filter(
    (s) => s.city.toLowerCase() === city.toLowerCase() && s.aqi !== null && !s.isEstimate && s.freshnessStatus !== 'stale'
  );
  const pms = active.map(pm25Of).filter((v): v is number => v !== null);
  const forecast = await fetchHourlyPm25(lat, lng);
  return {
    name: c.city,
    city: c.city,
    aqi: c.avgAqi,
    category: getAQICategory(c.avgAqi),
    pm25: pms.length ? Math.round(pms.reduce((a, b) => a + b, 0) / pms.length) : null,
    isEstimate: false,
    basis: `Average of ${c.activeStationCount} reporting official stations`,
    updated: c.lastUpdated,
    lat,
    lng,
    forecast,
  };
}

/** City average for a city outside NCR, from the live CPCB feed. */
async function getOtherCitySnapshot(city: OtherCity): Promise<AQISnapshot | null> {
  const board = await getCityBoard(city);
  if (!board || board.summary.avgAqi === null || !board.summary.lastUpdated) return null;
  const { summary } = board;
  const forecast = await fetchHourlyPm25(city.latitude, city.longitude);
  return {
    name: city.name,
    city: city.name,
    aqi: summary.avgAqi!,
    category: getAQICategory(summary.avgAqi!),
    pm25: summary.avgPm25,
    isEstimate: false,
    basis: `Average of ${summary.activeStationCount} reporting official stations`,
    updated: summary.lastUpdated!,
    lat: city.latitude,
    lng: city.longitude,
    forecast,
  };
}

async function getOtherStationSnapshot(stationId: string): Promise<AQISnapshot | null> {
  const s = (await getOtherStations()).find((x) => x.id === stationId);
  if (!s || s.aqi === null) return null;
  const forecast = await fetchHourlyPm25(s.latitude, s.longitude);
  return {
    name: s.name,
    city: s.city,
    aqi: s.aqi,
    category: s.category,
    pm25: pm25Of(s),
    isEstimate: false,
    basis: `Official ${s.agency ?? 'CPCB'} station reading`,
    updated: s.lastUpdated,
    lat: s.latitude,
    lng: s.longitude,
    forecast,
  };
}

/** Area without a station in a city outside NCR: distance-weighted estimate from live stations within 15 km. */
async function getOtherAreaSnapshot(city: OtherCity, area: OtherArea): Promise<AQISnapshot | null> {
  const real = (await getOtherStations()).filter(isActive);
  const est = estimateFromNeighbors(
    { id: `est-${area.name}`, name: area.name, city: city.name, state: city.state, latitude: area.latitude, longitude: area.longitude },
    real
  );
  if (!est || est.aqi === null) return null;
  const forecast = await fetchHourlyPm25(area.latitude, area.longitude);
  return {
    name: area.name,
    city: city.name,
    aqi: est.aqi,
    category: est.category,
    pm25: pm25Of(est),
    isEstimate: true,
    basis: 'No station here, estimated from the nearest official stations',
    updated: est.lastUpdated,
    lat: area.latitude,
    lng: area.longitude,
    forecast,
  };
}

/** Resolve a share target (from /api/card) to a snapshot. Unknown ids return null. */
export async function getSnapshotForTarget(kind: string, id: string): Promise<AQISnapshot | null> {
  if (kind === 'station') return findStation(id) ? getStationSnapshot(id) : getOtherStationSnapshot(id);
  if (kind === 'city') {
    if (OTHER_CITY_BY_KEY[id]) return getOtherCitySnapshot(OTHER_CITY_BY_KEY[id]);
    const c = CITY_CENTERS[id];
    return c ? getCitySnapshot(c.name, c.lat, c.lng) : null;
  }
  if (kind === 'place') {
    const p = findPlace(id);
    if (p) return getPointSnapshot(p.name, p.city, p.latitude, p.longitude);
    const o = findOtherArea(id);
    return o ? getOtherAreaSnapshot(o.city, o.area) : null;
  }
  return null;
}
