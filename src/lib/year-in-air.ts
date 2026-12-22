import data from './fixtures/year-in-air-2026.json';
import { PM25_PER_CIGARETTE } from './aqi/exposure';
import { INDIA_PM25_24H_LIMIT } from './aqi/area-insights';

/** PM2.5 over 2026 for cities with enough official readings. Built by scripts/year_in_air.py. */
export interface YearCity {
  key: string;
  name: string;
  state: string;
  stations: number;
  /** Days with enough readings to count */
  days: number;
  /** Average PM2.5, µg/m³, weighted so that missing days don't favour a season */
  avg: number;
  /** Days over India's 24-hour limit, out of `days` */
  over: number;
  who: number;
  worst: [date: string, pm25: number];
  best: [date: string, pm25: number];
  /** Average PM2.5 per month, January first */
  months: number[];
  cigarettes: number;
  /** 1 = most polluted */
  rank: number;
}

export const YEAR_META = data.meta;

/** Rounded to the nearest 10: the comparison is too rough for more. */
export const cigarettesFor = (avg: number, days: number) => Math.round((avg * days) / PM25_PER_CIGARETTE / 10) * 10;

export const YEAR_CITIES: YearCity[] = data.cities.map((c, i) => ({
  ...c,
  worst: [String(c.worst[0]), Number(c.worst[1])],
  best: [String(c.best[0]), Number(c.best[1])],
  cigarettes: cigarettesFor(c.avg, data.meta.totalDays),
  rank: i + 1,
}));

const BY_KEY = new Map(YEAR_CITIES.map((c) => [c.key, c]));
export const yearFor = (key: string): YearCity | undefined => BY_KEY.get(key);

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const monthName = (i: number) => MONTHS[i];

/** "9 November" */
export function longDate(date: string): string {
  const [, m, d] = date.split('-').map(Number);
  return `${d} ${MONTHS[m - 1]}`;
}

export const overPercent = (c: YearCity) => Math.round((c.over / c.days) * 100);
export const worstMonth = (c: YearCity) => c.months.indexOf(Math.max(...c.months));
export const bestMonth = (c: YearCity) => c.months.indexOf(Math.min(...c.months));

/** The city people compare with first: Delhi, or Mumbai for Delhi itself. */
export function defaultRival(key: string): YearCity {
  return yearFor(key === 'delhi' ? 'mumbai' : 'delhi')!;
}

/** Bar colour by India's PM2.5 bands */
export function pmColor(pm25: number): string {
  if (pm25 <= 30) return '#34d399';
  if (pm25 <= INDIA_PM25_24H_LIMIT) return '#a3e635';
  if (pm25 <= 90) return '#facc15';
  if (pm25 <= 120) return '#fb923c';
  return '#f87171';
}

export function versusLine(a: YearCity, b: YearCity): string {
  const hi = a.avg >= b.avg ? a : b;
  const lo = hi === a ? b : a;
  const pct = Math.round((hi.avg / lo.avg - 1) * 100);
  if (pct < 3) return `${a.name} and ${b.name} breathed about the same air this year.`;
  const times = hi.avg / lo.avg;
  return times >= 1.95
    ? `${hi.name}'s air was ${times.toFixed(1)} times as polluted as ${lo.name}'s.`
    : `${hi.name}'s air was ${pct}% more polluted than ${lo.name}'s.`;
}

export function yearShareText(c: YearCity, url: string): string {
  return `${c.name}'s year in air: breathing it in 2026 was like smoking about ${c.cigarettes.toLocaleString('en-IN')} cigarettes 🚬\nCheck your city: ${url}`;
}
