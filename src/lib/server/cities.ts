import 'server-only';
import { unstable_cache } from 'next/cache';
import type { PollutantId, StationMeasurement } from '@/types/aqi';
import { CPCBProvider } from '../providers/cpcb';
import { OTHER_CITY_BY_KEY, feedCityKey, type OtherCity } from '../fixtures/other-cities';
import { getAQICategory } from '../aqi/category';
import { POLLUTANT_META } from '../aqi/compact';
import { summarizeStations, type BoardSummary } from '../aqi/board';
import { rankCities, type CityIdentity, type IndiaCityRow } from '../aqi/india-ranking';
import { CITY_CENTERS } from '../places';
import { lastGoodCopy, rejudge } from './last-good';
import { feedWindow } from '../aqi/feed-window';

/** Cached without the fixed text and the pollutants a station lacks: Next refuses cache entries over 2 MB. */
type SlimStation = Omit<StationMeasurement, 'category' | 'pollutants'> & { pollutants: Partial<StationMeasurement['pollutants']> };

const slim = ({ category: _category, pollutants, ...rest }: StationMeasurement): SlimStation => ({
  ...rest,
  pollutants: Object.fromEntries(Object.entries(pollutants).filter(([, p]) => p.isAvailable)),
});

const expand = (s: SlimStation): StationMeasurement => ({
  ...s,
  category: getAQICategory(s.aqi),
  pollutants: Object.fromEntries(
    (Object.keys(POLLUTANT_META) as PollutantId[]).map((id) => [
      id,
      s.pollutants[id] ?? { id, ...POLLUTANT_META[id], value: null, subIndex: null, isAvailable: false, pollutantStatus: 'not_monitored' },
    ])
  ) as StationMeasurement['pollutants'],
});

/** Thrown so a feed read that lost some pages is used once but never cached as "all of India". */
class PartialFeedError extends Error {
  readonly #stations: StationMeasurement[];
  constructor(stations: StationMeasurement[]) {
    super('PARTIAL_FEED');
    this.#stations = stations; // private, so logging the error doesn't print every station
  }
  get stations() {
    return this.#stations;
  }
}

/**
 * Every CPCB station in India under the feed's own city names, cached once per 10-minute feed
 * window (see feedWindow). Throws when empty so an empty result is never cached.
 */
const getBoardCached = unstable_cache(
  async (_window: string): Promise<SlimStation[]> => {
    const provider = new CPCBProvider();
    if (!provider.isConfigured()) throw new Error('NO_API_KEY');
    const { stations, complete } = await provider.fetchAllIndiaStations();
    if (stations.length === 0) throw new Error('NO_CITY_DATA');
    if (!complete) throw new PartialFeedError(stations);
    return stations.map(slim);
  },
  ['india-board-v1'],
  { revalidate: 1800 }
);

const lastGoodBoard = lastGoodCopy(getBoardCached, 'india-board-last-good-v1');

async function allStations(): Promise<StationMeasurement[] | null> {
  try {
    const board = await getBoardCached(feedWindow());
    await lastGoodBoard.save();
    return board.map(expand);
  } catch (e) {
    const saved = await lastGoodBoard.read();
    if (saved) return saved.map(expand).map((s) => rejudge(s));
    return e instanceof PartialFeedError ? e.stations : null;
  }
}

export const cityKeyOf = (s: StationMeasurement): string | undefined => feedCityKey(s.city, s.state);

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

/** Every station in India (used for location lookups, area estimates and rankings). */
export async function getOtherStations(): Promise<StationMeasurement[]> {
  return (await allStations()) ?? [];
}


const NCR_IDENTITY: Record<string, CityIdentity> = Object.fromEntries(
  Object.entries(CITY_CENTERS).map(([key, c]) => [
    c.name.toLowerCase(),
    { key, name: c.name, state: key === 'delhi' ? 'Delhi' : key === 'gurugram' || key === 'faridabad' ? 'Haryana' : 'Uttar Pradesh', latitude: c.lat, longitude: c.lng },
  ])
);

/** Every reporting Indian city by AQI, most polluted first. Empty when the feed is down. */
export async function getIndiaRanking(): Promise<IndiaCityRow[]> {
  return rankCities((await allStations()) ?? [], (s) => {
    const ncr = NCR_IDENTITY[s.city.trim().toLowerCase()];
    if (ncr) return ncr;
    const key = cityKeyOf(s);
    return key ? OTHER_CITY_BY_KEY[key] : undefined;
  });
}
