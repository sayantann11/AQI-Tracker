import type { HourlyPoint } from './exposure';
import type { PollutantId } from '@/types/aqi';

/** India's 24-hour PM2.5 standard (NAAQS), in µg/m³. */
export const INDIA_PM25_24H_LIMIT = 60;

const POINTS = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'] as const;

/** Compass direction from point A to point B, e.g. "south-east". */
export function compassDirection(lat1: number, lng1: number, lat2: number, lng2: number): string {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const y = Math.sin(toRad(lng2 - lng1)) * Math.cos(toRad(lat2));
  const x =
    Math.cos(toRad(lat1)) * Math.sin(toRad(lat2)) - Math.sin(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.cos(toRad(lng2 - lng1));
  const deg = ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
  return POINTS[Math.round(deg / 45) % 8];
}

const POLLUTANT_LABEL: Record<PollutantId, string> = {
  pm25: 'PM2.5',
  pm10: 'PM10',
  no2: 'nitrogen dioxide',
  so2: 'sulphur dioxide',
  co: 'carbon monoxide',
  o3: 'ozone',
  nh3: 'ammonia',
};
export const pollutantLabel = (id: PollutantId | null | undefined): string | null => (id ? POLLUTANT_LABEL[id] ?? null : null);

export interface DayAverage {
  /** IST date, YYYY-MM-DD */
  date: string;
  pm25: number;
}

export interface WeekSummary {
  days: DayAverage[];
  /** Mean of the daily averages, µg/m³ */
  average: number;
  daysOverLimit: number;
  worst: DayAverage;
  cleanest: DayAverage;
  /** Hour of day (0-23, IST) with the lowest and highest average PM2.5 over the period */
  cleanestHour: number;
  dirtiestHour: number;
}

/**
 * Daily averages and time-of-day pattern from hourly PM2.5. Days with fewer than 18 hourly values
 * are left out so a part-day never reads as a full one. Null when fewer than 3 full days remain.
 */
export function summarizeWeek(points: HourlyPoint[]): WeekSummary | null {
  const byDay = new Map<string, number[]>();
  const byHour = new Map<number, number[]>();
  for (const p of points) {
    if (!Number.isFinite(p.pm25) || p.pm25 < 0) continue;
    const day = p.time.slice(0, 10);
    const hour = Number(p.time.slice(11, 13));
    if (!byDay.has(day)) byDay.set(day, []);
    byDay.get(day)!.push(p.pm25);
    if (Number.isInteger(hour)) {
      if (!byHour.has(hour)) byHour.set(hour, []);
      byHour.get(hour)!.push(p.pm25);
    }
  }
  const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
  const days: DayAverage[] = [...byDay.entries()]
    .filter(([, v]) => v.length >= 18)
    .map(([date, v]) => ({ date, pm25: Math.round(mean(v)) }))
    .sort((a, b) => a.date.localeCompare(b.date));
  if (days.length < 3) return null;
  const hours = [...byHour.entries()].map(([h, v]) => ({ h, avg: mean(v) }));
  const byAvg = [...hours].sort((a, b) => a.avg - b.avg || a.h - b.h);
  const byPm = [...days].sort((a, b) => a.pm25 - b.pm25 || a.date.localeCompare(b.date));
  return {
    days,
    average: Math.round(mean(days.map((d) => d.pm25))),
    daysOverLimit: days.filter((d) => d.pm25 > INDIA_PM25_24H_LIMIT).length,
    worst: byPm[byPm.length - 1],
    cleanest: byPm[0],
    cleanestHour: byAvg[0].h,
    dirtiestHour: byAvg[byAvg.length - 1].h,
  };
}

/** "6 am", "12 pm", "11 pm" */
export function hourLabel(h: number): string {
  const suffix = h < 12 ? 'am' : 'pm';
  const twelve = h % 12 === 0 ? 12 : h % 12;
  return `${twelve} ${suffix}`;
}

/** "Mon 8 Dec" from an IST date YYYY-MM-DD */
export function dayLabel(date: string): string {
  const d = new Date(`${date}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return date;
  return d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }).replace(',', '');
}

export interface NearReading {
  label: string;
  km: number;
  direction: string;
  aqi: number | null;
  category: string | null;
  pm25: number | null;
  pollutant: string | null;
}

/** Plain sentences about the area right now, from live station readings. Empty when there is nothing live. */
export function liveSentences(
  name: string,
  cityName: string,
  near: NearReading[],
  estimate: { aqi: number; category: string } | null,
  cityAvg: number | null
): string[] {
  const live = near.filter((n) => n.aqi !== null);
  if (live.length === 0) return [];
  const out: string[] = [];
  const first = live[0];
  const lead = first.pollutant ? `, with ${first.pollutant} as the main pollutant` : '';
  out.push(
    `The closest reporting station, ${first.label}, is ${first.km.toFixed(1)} km to the ${first.direction} and reads AQI ${first.aqi} (${first.category})${lead}.`
  );
  if (live.length > 1) {
    const vals = live.map((n) => n.aqi!);
    const lo = Math.min(...vals);
    const hi = Math.max(...vals);
    const worst = live.find((n) => n.aqi === hi)!;
    out.push(
      lo === hi
        ? `All ${live.length} nearby stations read AQI ${hi}.`
        : `Across the ${live.length} nearest stations the reading runs from ${lo} to ${hi}, highest at ${worst.label}.`
    );
  }
  if (estimate) {
    let cmp = '';
    if (cityAvg !== null) {
      const diff = estimate.aqi - cityAvg;
      cmp =
        Math.abs(diff) < 5
          ? `, about the same as the ${cityName} average of ${cityAvg}`
          : `, ${Math.abs(diff)} points ${diff > 0 ? 'above' : 'below'} the ${cityName} average of ${cityAvg}`;
    }
    out.push(`That puts the estimate for ${name} at AQI ${estimate.aqi} (${estimate.category})${cmp}.`);
  }
  return out;
}

/** Plain sentences about the last 7 days at this spot, from modelled hourly PM2.5. */
export function weekSentences(name: string, w: WeekSummary): string[] {
  const n = w.days.length;
  const over =
    w.daysOverLimit === 0
      ? `none of them went over India's 24-hour limit of ${INDIA_PM25_24H_LIMIT} µg/m³`
      : w.daysOverLimit === n
        ? `every one of them went over India's 24-hour limit of ${INDIA_PM25_24H_LIMIT} µg/m³`
        : `${w.daysOverLimit} of them went over India's 24-hour limit of ${INDIA_PM25_24H_LIMIT} µg/m³`;
  return [
    `Over the last ${n} full days, PM2.5 at ${name} averaged ${w.average} µg/m³, and ${over}.`,
    `The worst day was ${dayLabel(w.worst.date)} at ${w.worst.pm25} µg/m³ and the cleanest was ${dayLabel(w.cleanest.date)} at ${w.cleanest.pm25} µg/m³.`,
    `The air was usually cleanest around ${hourLabel(w.cleanestHour)} and dirtiest around ${hourLabel(w.dirtiestHour)}.`,
  ];
}
