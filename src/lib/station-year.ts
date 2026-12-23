import data from './fixtures/station-year-2026.json';
import { hourLabel, INDIA_PM25_24H_LIMIT } from './aqi/area-insights';
import { longDate, monthName } from './year-in-air';

/** One monitor's PM2.5 over 2026. Built by scripts/year_in_air.py. */
export interface StationYear {
  id: string;
  /** Days with enough readings to count */
  days: number;
  /** Days over India's 24-hour limit, out of `days` */
  over: number;
  worst: [date: string, pm25: number];
  best: [date: string, pm25: number];
  /** Average PM2.5 per month, January first */
  months: number[];
  /** Average PM2.5 by hour of the day in January, February, November and December. Index 15 is 3 pm to 4 pm. */
  winterHours: number[];
  /** Average PM2.5, µg/m³, weighted so that missing days don't favour a season */
  avg: number;
  /** 1 = most polluted. Null when the monitor often moves differently from the rest of Delhi NCR. */
  rank: number | null;
}

export const STATION_YEAR_META = data.meta;

export const STATION_YEARS: StationYear[] = data.stations.map((s) => ({
  ...s,
  worst: [String(s.worst[0]), Number(s.worst[1])],
  best: [String(s.best[0]), Number(s.best[1])],
}));

const BY_ID = new Map(STATION_YEARS.map((s) => [s.id, s]));
export const stationYear = (id: string): StationYear | undefined => BY_ID.get(id);

const DIWALI = '2026-11-08';

export interface HourSpan {
  from: number;
  /** Hour the span ends at, 1 to 24 */
  to: number;
  pm25: number;
}

/** The three hours in a row with the lowest average. */
export function cleanestHours(hours: number[]): HourSpan {
  let from = 0;
  const sum = (h: number) => hours[h] + hours[h + 1] + hours[h + 2];
  for (let h = 1; h <= 21; h++) if (sum(h) < sum(from)) from = h;
  return { from, to: from + 3, pm25: Math.round(sum(from) / 3) };
}

export const dirtiestHour = (hours: number[]): number => hours.indexOf(Math.max(...hours));

const extremes = (months: number[]) => ({
  worst: months.indexOf(Math.max(...months)),
  best: months.indexOf(Math.min(...months)),
});

const overLimit = (y: StationYear) => `${y.over} of the ${y.days} days with enough readings`;

/** Plain sentences about the year at this monitor. */
export function yearSentences(name: string, y: StationYear): string[] {
  const m = extremes(y.months);
  const out = [
    `PM2.5 at ${name} averaged ${Math.round(y.avg)} µg/m³ between 1 January and ${longDate(STATION_YEAR_META.end)}. It went over India's daily limit of ${INDIA_PM25_24H_LIMIT} on ${overLimit(y)}.`,
  ];
  out.push(
    y.rank
      ? `That puts it at number ${y.rank} of ${STATION_YEAR_META.ranked} Delhi NCR monitors, counting from the most polluted.`
      : 'This monitor often moves differently from the others in Delhi NCR, so treat its figures with some care. We leave it out of our ranking.'
  );
  out.push(
    `The worst day was ${longDate(y.worst[0])}${y.worst[0] === DIWALI ? ', Diwali' : ''}, at ${y.worst[1]} µg/m³. The cleanest was ${longDate(y.best[0])}, at ${y.best[1]}.`,
    `${monthName(m.worst)} was the worst month and ${monthName(m.best)} the cleanest.`
  );
  return out;
}

/** When the air is usually cleanest and dirtiest on a winter day. */
export function winterHoursSentence(name: string, y: StationYear): string {
  const c = cleanestHours(y.winterHours);
  const d = dirtiestHour(y.winterHours);
  return `In January, February, November and December, the air at ${name} was usually cleanest from ${hourLabel(c.from)} to ${hourLabel(c.to % 24)}, when PM2.5 averaged ${c.pm25} µg/m³. It was worst around ${hourLabel(d)}, at ${y.winterHours[d]}. At 7 am, when many people walk, it averaged ${y.winterHours[7]}.`;
}
