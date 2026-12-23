import data from './fixtures/city-hours-2026.json';
import { cleanestHours, clockLabel, dirtiestHour, spanLabel } from './aqi/hours';

export type Season = 'winter' | 'summer' | 'rain';

/**
 * Average PM2.5 at each hour of the day in a city, by season. Index 15 is 3 pm to 4 pm.
 * Winter is January, February, November and December. Built by scripts/year_in_air.py.
 */
export interface CityHours {
  key: string;
  name: string;
  state: string;
  /** Monitors behind the winter values */
  stations: number;
  winter: number[];
  summer?: number[];
  rain?: number[];
}

export const HOURS_META = data.meta;
export const CITY_HOURS: CityHours[] = data.cities;

const BY_KEY = new Map(CITY_HOURS.map((c) => [c.key, c]));
export const cityHours = (key: string): CityHours | undefined => BY_KEY.get(key);

/** How many times dirtier the worst hour is than the cleanest three. */
export const swing = (hours: number[]): number => Math.max(...hours) / cleanestHours(hours).pm25;

/** Below this the hour you go out hardly matters. */
const SMALL_SWING = 1.35;

const PERIOD: Record<Exclude<Season, 'winter'>, string> = {
  summer: 'From March to June',
  rain: 'In the monsoon months, July to September,',
};

/** "From March to June it is cleanest from 2 pm to 5 pm (20 µg/m³)." */
export function seasonSentence(season: Exclude<Season, 'winter'>, hours: number[]): string {
  const c = cleanestHours(hours);
  return swing(hours) < SMALL_SWING
    ? `${PERIOD[season]} the hour makes little difference: PM2.5 stays between ${Math.min(...hours)} and ${Math.max(...hours)}.`
    : `${PERIOD[season]} it is cleanest from ${spanLabel(c)}, at ${c.pm25}, and worst around ${clockLabel(dirtiestHour(hours))}, at ${Math.max(...hours)}.`;
}

/** When the air in a city is usually cleanest and dirtiest, season by season. */
export function cityHoursSentences(c: CityHours, name = c.name): string[] {
  const best = cleanestHours(c.winter);
  const worst = dirtiestHour(c.winter);
  return [
    `In winter, the air in ${name} is usually cleanest from ${spanLabel(best)}, when PM2.5 averages ${best.pm25} µg/m³. It is worst around ${clockLabel(worst)}, at ${c.winter[worst]}.`,
    ...(worst === 7 ? [] : [`At 7 am, when many people walk, it averages ${c.winter[7]}.`]),
    ...(['summer', 'rain'] as const).flatMap((s) => (c[s] ? [seasonSentence(s, c[s]!)] : [])),
  ];
}
