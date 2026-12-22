import type { StationMeasurement } from '@/types/aqi';

export interface BoardSummary {
  stationCount: number;
  activeStationCount: number;
  avgAqi: number | null;
  avgPm25: number | null;
  maxStation: { name: string; aqi: number } | null;
  minStation: { name: string; aqi: number } | null;
  /** ISO time of the newest reading used */
  lastUpdated: string | null;
}

/** Same rule as the rest of the site: only measured stations that reported within 3 hours feed the average. */
export function isActive(s: StationMeasurement): boolean {
  return s.aqi !== null && s.aqi > 0 && !s.isEstimate && (s.freshnessStatus === 'fresh' || s.freshnessStatus === 'delayed');
}

export function summarizeStations(stations: StationMeasurement[]): BoardSummary {
  const active = stations.filter(isActive);
  if (active.length === 0) {
    return { stationCount: stations.length, activeStationCount: 0, avgAqi: null, avgPm25: null, maxStation: null, minStation: null, lastUpdated: null };
  }
  const aqis = active.map((s) => s.aqi as number);
  const pms = active.map((s) => s.pollutants?.pm25?.value).filter((v): v is number => typeof v === 'number');
  const max = active.reduce((a, b) => ((b.aqi as number) > (a.aqi as number) ? b : a));
  const min = active.reduce((a, b) => ((b.aqi as number) < (a.aqi as number) ? b : a));
  const newest = active.reduce((a, b) => (Date.parse(b.lastUpdated) > Date.parse(a.lastUpdated) ? b : a));
  return {
    stationCount: stations.length,
    activeStationCount: active.length,
    avgAqi: Math.round(aqis.reduce((a, b) => a + b, 0) / aqis.length),
    avgPm25: pms.length ? Math.round(pms.reduce((a, b) => a + b, 0) / pms.length) : null,
    maxStation: { name: max.name, aqi: max.aqi as number },
    minStation: { name: min.name, aqi: min.aqi as number },
    lastUpdated: newest.lastUpdated,
  };
}
