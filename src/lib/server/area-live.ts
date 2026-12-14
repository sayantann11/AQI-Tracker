import 'server-only';
import type { StationMeasurement } from '@/types/aqi';
import { getLatestData } from './live';
import { getCityBoard, getOtherStations } from './cities';
import { estimateFromNeighbors } from '../aqi/neighbors';
import { isActive } from '../aqi/board';
import { fetchPastPm25 } from '../providers/forecast';
import { calculateDistanceKm } from '../utils/geo';
import { summarizeWeek, pollutantLabel, type WeekSummary } from '../aqi/area-insights';
import type { OtherCity, OtherArea } from '../fixtures/other-cities';

export interface StationLive {
  aqi: number | null;
  category: string | null;
  pm25: number | null;
  pollutant: string | null;
}

export interface AreaLive {
  /** Live reading per station id */
  readings: Record<string, StationLive>;
  estimate: { aqi: number; category: string } | null;
  cityAvg: number | null;
  week: WeekSummary | null;
}

const usable = (s: StationMeasurement) => s.aqi !== null && !s.isEstimate && s.freshnessStatus !== 'stale';

function toLive(s: StationMeasurement): StationLive {
  return {
    aqi: s.aqi,
    category: s.aqi !== null ? s.category.label : null,
    pm25: s.pollutants?.pm25?.value ?? null,
    pollutant: pollutantLabel(s.prominentPollutant),
  };
}

function estimateAt(name: string, city: string, state: string, lat: number, lng: number, stations: StationMeasurement[]) {
  const est = estimateFromNeighbors({ id: `est-${name}`, name, city, state, latitude: lat, longitude: lng }, stations);
  return est && est.aqi !== null ? { aqi: est.aqi, category: est.category.label } : null;
}

/** Live readings, estimate, city average and the 7-day pattern for a Delhi NCR area. Never throws. */
export async function getNcrAreaLive(name: string, city: string, lat: number, lng: number, stationIds: string[]): Promise<AreaLive> {
  const [data, past] = await Promise.all([getLatestData().catch(() => null), fetchPastPm25(lat, lng)]);
  const readings: Record<string, StationLive> = {};
  let estimate: AreaLive['estimate'] = null;
  let cityAvg: number | null = null;
  if (data) {
    for (const id of stationIds) {
      const s = data.stations.find((x) => x.id === id);
      if (s && usable(s)) readings[id] = toLive(s);
    }
    estimate = estimateAt(name, city, 'India', lat, lng, data.stations.filter(usable));
    cityAvg = data.cities.find((c) => c.city.toLowerCase() === city.toLowerCase())?.avgAqi ?? null;
  }
  return { readings, estimate, cityAvg, week: summarizeWeek(past) };
}

/** Same for an area in a city outside NCR, using the given live stations. Never throws. */
export async function getOtherAreaLive(city: OtherCity, area: OtherArea, stations: StationMeasurement[]): Promise<AreaLive> {
  const [board, past] = await Promise.all([getCityBoard(city).catch(() => null), fetchPastPm25(area.latitude, area.longitude)]);
  const readings: Record<string, StationLive> = {};
  for (const s of stations) if (isActive(s) && s.aqi !== null) readings[s.id] = toLive(s);
  return {
    readings,
    estimate: estimateAt(area.name, city.name, city.state, area.latitude, area.longitude, stations.filter(isActive)),
    cityAvg: board?.summary.avgAqi ?? null,
    week: summarizeWeek(past),
  };
}

/** True when the live feed has stations for these cities but none within 15 km of the point. */
export async function otherAreaHasNoStation(lat: number, lng: number): Promise<boolean> {
  const stations = (await getOtherStations()).filter(isActive);
  if (stations.length === 0) return false; // feed down: don't hide anything
  return !stations.some((s) => calculateDistanceKm(lat, lng, s.latitude, s.longitude) <= 15);
}
