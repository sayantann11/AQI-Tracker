import 'server-only';
import type { StationMetadata } from '../fixtures/delhi-stations';
import { DELHI_NCR_STATIONS } from '../fixtures/delhi-stations';
import { compassDirection, pollutantLabel, summarizeWeek, type WeekSummary } from '../aqi/area-insights';
import { stationSentences, type NearStationReading } from '../aqi/station-insights';
import { fetchPastPm25 } from '../providers/forecast';
import { stationSearchName } from '../station-label';
import { calculateDistanceKm } from '../utils/geo';
import { getLatestData } from './live';

export interface StationInsightData {
  now: { aqi: number; category: string } | null;
  sentences: string[];
  week: WeekSummary | null;
}

/** How a station compares with its city and neighbours, and its 7-day pattern. Never throws. */
export async function getStationInsights(station: StationMetadata): Promise<StationInsightData> {
  const [data, past] = await Promise.all([
    getLatestData().catch(() => null),
    fetchPastPm25(station.latitude, station.longitude),
  ]);
  const usable = (data?.stations ?? []).filter((s) => s.aqi !== null && !s.isEstimate && s.freshnessStatus !== 'stale');
  const own = usable.find((s) => s.id === station.id);
  const inCity = usable.filter((s) => s.city.toLowerCase() === station.city.toLowerCase());
  const near: NearStationReading[] = usable
    .filter((s) => s.id !== station.id)
    .map((s) => {
      const known = DELHI_NCR_STATIONS.find((k) => k.id === s.id);
      return {
        label: known ? stationSearchName(known) : s.name.replace(/\s*-\s*[A-Z]+$/, ''),
        km: calculateDistanceKm(station.latitude, station.longitude, s.latitude, s.longitude),
        direction: compassDirection(station.latitude, station.longitude, s.latitude, s.longitude),
        aqi: s.aqi!,
      };
    })
    .filter((n) => n.km <= 15)
    .sort((a, b) => a.km - b.km);
  const cityAvg = data?.cities.find((c) => c.city.toLowerCase() === station.city.toLowerCase())?.avgAqi ?? null;
  return {
    now: own ? { aqi: own.aqi!, category: own.category.label } : null,
    sentences: stationSentences(
      stationSearchName(station),
      station.city,
      own
        ? { id: own.id, aqi: own.aqi!, category: own.category.label, pollutant: pollutantLabel(own.prominentPollutant) }
        : null,
      cityAvg,
      inCity.map((s) => ({ id: s.id, aqi: s.aqi! })),
      near
    ),
    week: summarizeWeek(past),
  };
}
