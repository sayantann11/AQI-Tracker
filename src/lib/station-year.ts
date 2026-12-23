import data from './fixtures/station-year-2026.json';
import { INDIA_PM25_24H_LIMIT } from './aqi/area-insights';
import { cleanestHours, clockLabel, dirtiestHour, spanLabel } from './aqi/hours';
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
  /** Average PM2.5 per month, January first. Null for a month with too few readings. */
  months: Array<number | null>;
  /** Average PM2.5 by hour of the day over the winter months. Index 15 is 3 pm to 4 pm. */
  winterHours: number[] | null;
  /** Average PM2.5, µg/m³. Over a full year it is weighted so that missing days don't favour a season. */
  avg: number;
  /** 1 = most polluted. Null when the monitor often moves differently from the rest of Delhi NCR, or lacks a full year. */
  rank: number | null;
  /** Only for a monitor without a full year of readings, most often a new one */
  part?: {
    /** Its first day in the archive */
    since: string;
    /** Average of a typical Delhi NCR monitor on the same days */
    typical: number;
    /** The months behind `winterHours`, 1 to 12 */
    winterMonths: number[];
    /** False when it often moves differently from the rest of Delhi NCR */
    steady: boolean;
  };
}

export const STATION_YEAR_META = data.meta;

type Row = Omit<StationYear, 'worst' | 'best' | 'part'> & {
  worst: Array<string | number>;
  best: Array<string | number>;
  since?: string;
  typical?: number;
  winterMonths?: number[];
  steady?: boolean;
};

export const STATION_YEARS: StationYear[] = (data.stations as Row[]).map(({ since, typical, winterMonths, steady, ...s }) => ({
  ...s,
  worst: [String(s.worst[0]), Number(s.worst[1])],
  best: [String(s.best[0]), Number(s.best[1])],
  part: since ? { since, typical: typical!, winterMonths: winterMonths!, steady: steady! } : undefined,
}));

const BY_ID = new Map(STATION_YEARS.map((s) => [s.id, s]));
export const stationYear = (id: string): StationYear | undefined => BY_ID.get(id);

const DIWALI = '2026-11-08';
const CARE = 'This monitor often moves differently from the others in Delhi NCR, so treat its figures with some care.';

/** Best and worst month, once at least half a year is covered. */
function extremes(months: StationYear['months']): { worst: number; best: number } | null {
  const known = months.filter((m): m is number => m !== null);
  return known.length < 6 ? null : { worst: months.indexOf(Math.max(...known)), best: months.indexOf(Math.min(...known)) };
}

/** "January, February, November and December" */
const monthList = (months: number[]): string =>
  months.map((m) => monthName(m - 1)).join(', ').replace(/, ([^,]+)$/, ' and $1');

function partSentences(name: string, y: StationYear, { since, typical, steady }: NonNullable<StationYear['part']>): string[] {
  const avg = Math.round(y.avg);
  // Some monitors reach the archive a few days late, so a first day in early January is no late start
  const [start, days] =
    since > `${STATION_YEAR_META.year}-01-10`
      ? [`Readings from this monitor go back to ${longDate(since)}.`, `the ${y.days} days with enough of them`]
      : [`This monitor has enough readings on ${y.days} days of ${STATION_YEAR_META.year}.`, 'those days'];
  return [
    `${start} On ${days}, PM2.5 at ${name} averaged ${avg} µg/m³, ${avg === typical ? 'the same as' : `against ${typical}`} at a typical Delhi NCR monitor.`,
    `It went over India's daily limit of ${INDIA_PM25_24H_LIMIT} on ${y.over} of those days.`,
    ...(steady ? [] : [CARE]),
  ];
}

function fullSentences(name: string, y: StationYear): string[] {
  return [
    `PM2.5 at ${name} averaged ${Math.round(y.avg)} µg/m³ between 1 January and ${longDate(STATION_YEAR_META.end)}. It went over India's daily limit of ${INDIA_PM25_24H_LIMIT} on ${y.over} of the ${y.days} days with enough readings.`,
    y.rank
      ? `That puts it at number ${y.rank} of ${STATION_YEAR_META.ranked} Delhi NCR monitors, counting from the most polluted.`
      : `${CARE} We leave it out of our ranking.`,
  ];
}

/** Plain sentences about the year at this monitor. */
export function yearSentences(name: string, y: StationYear): string[] {
  const m = extremes(y.months);
  return [
    ...(y.part ? partSentences(name, y, y.part) : fullSentences(name, y)),
    `The worst day was ${longDate(y.worst[0])}${y.worst[0] === DIWALI ? ', Diwali' : ''}, at ${y.worst[1]} µg/m³. The cleanest was ${longDate(y.best[0])}, at ${y.best[1]}.`,
    ...(m ? [`${monthName(m.worst)} was the worst month and ${monthName(m.best)} the cleanest.`] : []),
  ];
}

/** When the air is usually cleanest and dirtiest on a winter day. */
export function winterHoursSentence(name: string, y: StationYear): string | null {
  const hours = y.winterHours;
  if (!hours) return null;
  const c = cleanestHours(hours);
  const d = dirtiestHour(hours);
  const walk = d === 7 ? '' : ` At 7 am, when many people walk, it averaged ${hours[7]}.`;
  return `In ${monthList(y.part?.winterMonths ?? [1, 2, 11, 12])}, the air at ${name} was usually cleanest from ${spanLabel(c)}, when PM2.5 averaged ${c.pm25} µg/m³. It was worst around ${clockLabel(d)}, at ${hours[d]}.${walk}`;
}
