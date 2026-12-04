import type { AQICategoryId } from '@/types/aqi';

/**
 * Exposure helpers used by the viral widgets (cigarette meter, activity traffic light, best window hour).
 * All functions are pure so they can be unit tested and used on the server and the client.
 */

/** Berkeley Earth rule of thumb: 22 µg/m³ of PM2.5 breathed for 24 hours ≈ 1 cigarette. */
export const PM25_PER_CIGARETTE = 22;
/** WHO 2021 Air Quality Guideline, 24-hour mean PM2.5. */
export const WHO_PM25_24H = 15;

export function cigarettesPerDay(pm25: number | null | undefined): number | null {
  if (pm25 === null || pm25 === undefined || !Number.isFinite(pm25) || pm25 < 0) return null;
  return Math.round((pm25 / PM25_PER_CIGARETTE) * 10) / 10;
}

export function whoMultiple(pm25: number | null | undefined): number | null {
  if (pm25 === null || pm25 === undefined || !Number.isFinite(pm25) || pm25 < 0) return null;
  return Math.round((pm25 / WHO_PM25_24H) * 10) / 10;
}

export type Light = 'green' | 'yellow' | 'red';

export interface ActivityAdvice {
  id: 'walk' | 'kids' | 'sensitive';
  label: string;
  light: Light;
  note: string;
}

const NOTES: Record<Light, Record<ActivityAdvice['id'], string>> = {
  green: {
    walk: 'Good time for a walk or run.',
    kids: 'Fine for outdoor play.',
    sensitive: 'No special precautions needed.',
  },
  yellow: {
    walk: 'Keep it short and easy. Avoid busy roads.',
    kids: 'Limit long or intense outdoor play.',
    sensitive: 'Reduce outdoor exertion and watch for symptoms.',
  },
  red: {
    walk: 'Not recommended. Exercise indoors today.',
    kids: 'Keep play indoors today.',
    sensitive: 'Stay indoors and keep medication handy.',
  },
};

const MATRIX: Record<AQICategoryId, [Light, Light, Light]> = {
  good: ['green', 'green', 'green'],
  satisfactory: ['green', 'green', 'yellow'],
  moderate: ['yellow', 'yellow', 'red'],
  poor: ['red', 'red', 'red'],
  very_poor: ['red', 'red', 'red'],
  severe: ['red', 'red', 'red'],
};

/** Traffic-light guidance per activity, based on the CPCB NAQI health categories. */
export function activityAdvice(categoryId: AQICategoryId): ActivityAdvice[] {
  const [walk, kids, sensitive] = MATRIX[categoryId] ?? MATRIX.moderate;
  return [
    { id: 'walk', label: 'Morning walk & running', light: walk, note: NOTES[walk].walk },
    { id: 'kids', label: 'Kids outdoor play', light: kids, note: NOTES[kids].kids },
    { id: 'sensitive', label: 'Elderly, asthma & heart patients', light: sensitive, note: NOTES[sensitive].sensitive },
  ];
}

export interface HourlyPoint {
  /** Local IST time, ISO without zone, e.g. 2026-12-03T14:00 */
  time: string;
  pm25: number;
}

export interface BestWindow {
  start: string;
  end: string;
  avgPm25: number;
  /** How much lower than the worst 2 hours in the same period, in percent */
  improvementPct: number;
}

/**
 * Finds the consecutive `hours`-long window with the lowest mean PM2.5 between `fromHour` and `toHour`
 * (local time) within the next 24 points. Night hours are skipped because nobody airs a house at 3 AM.
 */
export function findBestWindow(
  points: HourlyPoint[],
  { hours = 2, fromHour = 6, toHour = 22 }: { hours?: number; fromHour?: number; toHour?: number } = {}
): BestWindow | null {
  const next = points.slice(0, 24);
  const hourOf = (t: string) => Number(t.slice(11, 13));
  let best: { i: number; avg: number } | null = null;
  let worst = -Infinity;
  for (let i = 0; i + hours <= next.length; i++) {
    const slice = next.slice(i, i + hours);
    const startH = hourOf(slice[0].time);
    const endH = startH + hours;
    if (startH < fromHour || endH > toHour) continue;
    // windows must be consecutive hours
    if (slice.some((p, k) => k > 0 && hourOf(p.time) !== (startH + k) % 24)) continue;
    const avg = slice.reduce((s, p) => s + p.pm25, 0) / hours;
    if (!best || avg < best.avg) best = { i, avg };
    if (avg > worst) worst = avg;
  }
  if (!best) return null;
  const startT = next[best.i].time;
  const endHour = (hourOf(startT) + hours) % 24;
  return {
    start: startT,
    end: `${startT.slice(0, 11)}${String(endHour).padStart(2, '0')}:00`,
    avgPm25: Math.round(best.avg),
    improvementPct: worst > 0 ? Math.round(((worst - best.avg) / worst) * 100) : 0,
  };
}

/** "14:00" -> "2 PM" */
export function formatHour(isoLocal: string): string {
  const h = Number(isoLocal.slice(11, 13));
  const suffix = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12} ${suffix}`;
}
