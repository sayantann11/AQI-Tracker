import type { StationMeasurement } from '@/types/aqi';
import { summarizeStations } from './board';
import { cigarettesPerDay } from './exposure';
import { getAQICategory } from './category';

export interface IndiaCityRow {
  key: string;
  name: string;
  state: string;
  aqi: number;
  category: string;
  color: string;
  pm25: number | null;
  cigarettes: number | null;
  stations: number;
  lastUpdated: string;
  lat: number;
  lng: number;
}

export interface CityIdentity {
  key: string;
  name: string;
  state: string;
  latitude: number;
  longitude: number;
}

/**
 * Indian cities by AQI, most polluted first. A city's AQI is the average of its reporting stations, the way
 * CPCB's daily bulletin works it out. Cities with no reading from the last 3 hours are left out, and so are
 * cities with no PM2.5 reading: PM2.5 sets most winter AQIs, so without it a city looks cleaner than it is.
 */
export function rankCities(stations: StationMeasurement[], identify: (s: StationMeasurement) => CityIdentity | undefined): IndiaCityRow[] {
  const groups = new Map<string, { city: CityIdentity; stations: StationMeasurement[] }>();
  for (const s of stations) {
    const city = identify(s);
    if (!city) continue;
    const g = groups.get(city.key) ?? { city, stations: [] };
    g.stations.push(s);
    groups.set(city.key, g);
  }
  const rows: IndiaCityRow[] = [];
  for (const { city, stations: list } of groups.values()) {
    const sum = summarizeStations(list);
    if (sum.avgAqi === null || sum.avgPm25 === null || !sum.lastUpdated) continue;
    const cat = getAQICategory(sum.avgAqi);
    rows.push({
      key: city.key,
      name: city.name,
      state: city.state,
      aqi: sum.avgAqi,
      category: cat.label,
      color: cat.textColor,
      pm25: sum.avgPm25,
      cigarettes: cigarettesPerDay(sum.avgPm25),
      stations: sum.activeStationCount,
      lastUpdated: sum.lastUpdated,
      lat: city.latitude,
      lng: city.longitude,
    });
  }
  return rows.sort((a, b) => b.aqi - a.aqi || (b.pm25 ?? 0) - (a.pm25 ?? 0) || a.name.localeCompare(b.name));
}

/** 1-based place from the most polluted; cities on the same AQI share a place. */
export function placeOf(rows: IndiaCityRow[], key: string): number | null {
  const me = rows.find((r) => r.key === key);
  return me ? rows.filter((r) => r.aqi > me.aqi).length + 1 : null;
}

export interface StateRow {
  state: string;
  aqi: number;
  cities: number;
  worst: IndiaCityRow;
}

/** Average of city AQIs per state; states with a single reporting city are skipped, one city is not a state. */
export function rankStates(rows: IndiaCityRow[]): StateRow[] {
  const by = new Map<string, IndiaCityRow[]>();
  for (const r of rows) by.set(r.state, [...(by.get(r.state) ?? []), r]);
  return [...by.entries()]
    .filter(([, v]) => v.length >= 3)
    .map(([state, v]) => ({ state, aqi: Math.round(v.reduce((a, r) => a + r.aqi, 0) / v.length), cities: v.length, worst: v[0] }))
    .sort((a, b) => b.aqi - a.aqi);
}

const nth = (n: number) => {
  const t = n % 100;
  if (t >= 11 && t <= 13) return `${n}th`;
  return `${n}${['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`;
};

/** Plain sentences placing a city among the others right now. */
export function rankSentences(rows: IndiaCityRow[], key: string): string[] {
  const me = rows.find((r) => r.key === key);
  const place = placeOf(rows, key);
  if (!me || place === null || rows.length < 20) return [];
  const cleaner = rows.filter((r) => r.aqi < me.aqi).length;
  const out: string[] = [];
  out.push(
    place <= rows.length / 2
      ? `${me.name} is the ${place === 1 ? '' : `${nth(place)} `}most polluted of the ${rows.length} Indian cities reporting right now, with an AQI of ${me.aqi}.`
      : `${me.name} has an AQI of ${me.aqi}, and ${place - 1} of the ${rows.length} Indian cities reporting right now have worse air.`
  );
  const delhi = rows.find((r) => r.key === 'delhi');
  if (delhi && key !== 'delhi') {
    const d = delhi.aqi - me.aqi;
    out.push(d === 0 ? `That is the same as Delhi.` : `Delhi is at ${delhi.aqi}, ${Math.abs(d)} points ${d > 0 ? 'higher' : 'lower'}.`);
  } else if (cleaner > 0) {
    out.push(`${cleaner} cities have cleaner air.`);
  }
  return out;
}
