import 'server-only';
import type { AQIApiResponse, AQICategoryInfo, StationMeasurement } from '@/types/aqi';
import { AQIDataManager, summarizeCities } from '../providers/manager';
import { rejudge } from '../providers/cpcb';
import { estimateFromNeighbors } from '../aqi/neighbors';
import { getAQICategory } from '../aqi/category';
import { fetchHourlyPm25 } from '../providers/forecast';
import type { HourlyPoint } from '../aqi/exposure';
import { DELHI_NCR_STATIONS } from '../fixtures/delhi-stations';
import { CITY_CENTERS, findStation, findPlace } from '../places';
import { getCityBoard, getOtherStations } from './cities';
import { OTHER_CITY_BY_KEY, findOtherArea, type OtherCity, type OtherArea } from '../fixtures/other-cities';
import { IncompleteRead, liveCopy } from './live-copy';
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
  /** Time of the reading */
  updated: string;
  /** When the feed was read; the browser asks for a newer copy once this is a few minutes old */
  fetchedAt: string;
  lat: number;
  lng: number;
  forecast: HourlyPoint[];
}

const readLatest = liveCopy('aqi-latest-v3', async (): Promise<AQIApiResponse> => {
  const data = await new AQIDataManager().getLatestAQI();
  // Estimates alone, or part of the stations, are better than an empty page but must not replace a full copy.
  if (!data.success || !data.complete) throw new IncompleteRead(data);
  return data;
});

/**
 * Delhi NCR stations and city averages from the newest copy of the feed (see liveCopy). How fresh each reading is gets
 * judged at the time of the request, so old readings say that they are old. Null when nothing could be read.
 */
export async function getLatestData(maxAgeMs?: number): Promise<AQIApiResponse | null> {
  const copy = await readLatest(maxAgeMs);
  if (!copy) return null;
  const stations = copy.value.stations.map((s) => rejudge(s));
  return { ...copy.value, stations, cities: summarizeCities(stations) };
}

const pm25Of = (s: StationMeasurement) => s.pollutants?.pm25?.value ?? null;

async function getStationSnapshot(stationId: string, maxAgeMs?: number): Promise<AQISnapshot | null> {
  const data = await getLatestData(maxAgeMs);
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
    basis: !s.isEstimate
      ? `Official ${s.agency ?? 'CPCB'} station reading`
      : `Station offline right now, estimated from ${s.source.startsWith('Copernicus') ? 'the CAMS weather model' : 'nearby stations'}`,
    updated: s.lastUpdated,
    fetchedAt: data!.timestamp,
    lat: s.latitude,
    lng: s.longitude,
    forecast,
  };
}

/** Localities without a station: distance-weighted estimate from up to 3 live stations within 15 km. */
async function getPointSnapshot(name: string, city: string, lat: number, lng: number, maxAgeMs?: number): Promise<AQISnapshot | null> {
  const data = await getLatestData(maxAgeMs);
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
    fetchedAt: data.timestamp,
    lat,
    lng,
    forecast,
  };
}

/** City average of fresh, measured stations (same rule as the rest of the site). */
async function getCitySnapshot(city: string, lat: number, lng: number, maxAgeMs?: number): Promise<AQISnapshot | null> {
  const data = await getLatestData(maxAgeMs);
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
    fetchedAt: data!.timestamp,
    lat,
    lng,
    forecast,
  };
}

/** City average for a city outside NCR, from the live CPCB feed. */
async function getOtherCitySnapshot(city: OtherCity, maxAgeMs?: number): Promise<AQISnapshot | null> {
  const board = await getCityBoard(city, maxAgeMs);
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
    fetchedAt: board.stations[0].fetchedAt,
    lat: city.latitude,
    lng: city.longitude,
    forecast,
  };
}

async function getOtherStationSnapshot(stationId: string, maxAgeMs?: number): Promise<AQISnapshot | null> {
  const s = (await getOtherStations(maxAgeMs)).find((x) => x.id === stationId);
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
    fetchedAt: s.fetchedAt,
    lat: s.latitude,
    lng: s.longitude,
    forecast,
  };
}

/** Area without a station in a city outside NCR: distance-weighted estimate from live stations within 15 km. */
async function getOtherAreaSnapshot(city: OtherCity, area: OtherArea, maxAgeMs?: number): Promise<AQISnapshot | null> {
  const real = (await getOtherStations(maxAgeMs)).filter(isActive);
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
    fetchedAt: real[0].fetchedAt,
    lat: area.latitude,
    lng: area.longitude,
    forecast,
  };
}

/** Resolve a share target (from /api/card) to a snapshot no older than `maxAgeMs`. Unknown ids return null. */
export async function getSnapshotForTarget(kind: string, id: string, maxAgeMs?: number): Promise<AQISnapshot | null> {
  if (kind === 'station') return findStation(id) ? getStationSnapshot(id, maxAgeMs) : getOtherStationSnapshot(id, maxAgeMs);
  if (kind === 'city') {
    if (OTHER_CITY_BY_KEY[id]) return getOtherCitySnapshot(OTHER_CITY_BY_KEY[id], maxAgeMs);
    const c = CITY_CENTERS[id];
    return c ? getCitySnapshot(c.name, c.lat, c.lng, maxAgeMs) : null;
  }
  if (kind === 'place') {
    const p = findPlace(id);
    if (p) return getPointSnapshot(p.name, p.city, p.latitude, p.longitude, maxAgeMs);
    const o = findOtherArea(id);
    if (o) return getOtherAreaSnapshot(o.city, o.area, maxAgeMs);
    // Cards and widgets shared before the area got its own monitor, such as Noida Sector 150
    const s = DELHI_NCR_STATIONS.find((s) => s.slug === id);
    return s ? getStationSnapshot(s.id, maxAgeMs) : null;
  }
  return null;
}
