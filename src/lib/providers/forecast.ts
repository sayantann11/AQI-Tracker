import type { HourlyPoint } from '../aqi/exposure';
import { hourNow, pm25Series, type CamsSeries } from './cams';

/** "2026-12-23T14:00" in IST for an hour since 1970, UTC. The model's hours start on the UTC hour, half past in India. */
const istTime = (hour: number) => `${new Date((hour + 5.5) * 3600_000).toISOString().slice(0, 13)}:00`;

const points = (s: CamsSeries, from: number, to: number): HourlyPoint[] =>
  s.values.flatMap((pm25, i) => {
    const hour = s.start + i;
    return pm25 === null || hour < from || hour >= to ? [] : [{ time: istTime(hour), pm25 }];
  });

/** Pure: the current hour and the 23 after it. */
export const nextDay = (s: CamsSeries, now = hourNow()): HourlyPoint[] => points(s, now, now + 24);

/** Pure: the 7 days before the current hour (the past, not the forecast). */
export const lastWeek = (s: CamsSeries, now = hourNow()): HourlyPoint[] => points(s, now - 7 * 24, now);

/**
 * Hourly PM2.5 forecast (Copernicus CAMS model) for the next 24 hours, in IST.
 * Model values can under-read in severe smog, so we only use them to rank hours against each other.
 */
export async function fetchHourlyPm25(lat: number, lng: number): Promise<HourlyPoint[]> {
  return pm25Series(lat, lng).then((s) => nextDay(s), () => []);
}

/** Hourly PM2.5 for the last 7 days at a point (Copernicus CAMS model), in IST. Used for each area's weekly pattern. */
export async function fetchPastPm25(lat: number, lng: number): Promise<HourlyPoint[]> {
  return pm25Series(lat, lng).then((s) => lastWeek(s), () => []);
}
