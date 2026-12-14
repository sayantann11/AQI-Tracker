import 'server-only';
import { unstable_cache } from 'next/cache';
import type { StationMeasurement } from '@/types/aqi';
import { CPCBProvider } from '../providers/cpcb';
import { OTHER_CITIES, FEED_NAME_TO_KEY, type OtherCity } from '../fixtures/other-cities';
import { summarizeStations, type BoardSummary } from '../aqi/board';
import { feedWindow } from '../aqi/feed-window';

const ALL_FEED_NAMES = OTHER_CITIES.flatMap((c) => c.feedNames);

/**
 * Live stations for every non-NCR city we cover, from the same CPCB feed, cached once per
 * 10-minute feed window (see feedWindow). Throws when empty so an empty result is never cached.
 */
const getBoardCached = unstable_cache(
  async (_window: string): Promise<StationMeasurement[]> => {
    const provider = new CPCBProvider();
    if (!provider.isConfigured()) throw new Error('NO_API_KEY');
    const stations = await provider.fetchCityStations(ALL_FEED_NAMES);
    if (stations.length === 0) throw new Error('NO_CITY_DATA');
    return stations;
  },
  ['city-board-v2'],
  { revalidate: 1800 }
);

/** Last good board in this server instance; readings keep their real timestamps. */
let lastGoodBoard: StationMeasurement[] | null = null;

async function allStations(): Promise<StationMeasurement[] | null> {
  try {
    lastGoodBoard = await getBoardCached(feedWindow());
    return lastGoodBoard;
  } catch {
    return lastGoodBoard;
  }
}

export const cityKeyOf = (s: StationMeasurement): string | undefined => FEED_NAME_TO_KEY[s.city.trim().toLowerCase()];

export interface CityBoard {
  city: OtherCity;
  /** Every station the feed lists for the city, best AQI-reporting first by name. */
  stations: StationMeasurement[];
  summary: BoardSummary;
}

/** Stations and summary for one city, or null when the feed has nothing for it right now. */
export async function getCityBoard(city: OtherCity): Promise<CityBoard | null> {
  const all = await allStations();
  if (!all) return null;
  const stations = all
    .filter((s) => cityKeyOf(s) === city.key)
    .sort((a, b) => a.name.localeCompare(b.name));
  if (stations.length === 0) return null;
  return { city, stations, summary: summarizeStations(stations) };
}

/** All non-NCR stations (used for area estimates and station lookups). */
export async function getOtherStations(): Promise<StationMeasurement[]> {
  return (await allStations()) ?? [];
}

