import type { HourlyPoint } from '../aqi/exposure';

const BASE = 'https://air-quality-api.open-meteo.com/v1/air-quality';

/**
 * Hourly PM2.5 forecast (Copernicus CAMS model via Open-Meteo) for the next ~24 hours, in IST.
 * Model values can under-read in severe smog, so we only use them to rank hours against each other.
 * Cached for 30 minutes in the Next.js data cache, so ISR pages stay static.
 */
export async function fetchHourlyPm25(lat: number, lng: number): Promise<HourlyPoint[]> {
  const url = new URL(BASE);
  url.searchParams.set('latitude', lat.toFixed(3));
  url.searchParams.set('longitude', lng.toFixed(3));
  url.searchParams.set('hourly', 'pm2_5');
  url.searchParams.set('forecast_days', '2');
  url.searchParams.set('timezone', 'Asia/Kolkata');
  try {
    const res = await fetch(url.toString(), {
      headers: { Accept: 'application/json' },
      next: { revalidate: 1800 },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return [];
    const json = await res.json();
    return parseHourly(json, new Date());
  } catch {
    return [];
  }
}

/** Pure: keep points from the current IST hour onwards. */
export function parseHourly(json: any, now: Date): HourlyPoint[] {
  const times: string[] = json?.hourly?.time ?? [];
  const values: (number | null)[] = json?.hourly?.pm2_5 ?? [];
  const istNow = new Date(now.getTime() + 5.5 * 3600 * 1000).toISOString().slice(0, 13); // YYYY-MM-DDTHH in IST
  const out: HourlyPoint[] = [];
  times.forEach((t, i) => {
    const v = values[i];
    if (t.slice(0, 13) < istNow) return;
    if (typeof v === 'number' && Number.isFinite(v) && v >= 0) out.push({ time: t, pm25: v });
  });
  return out.slice(0, 24);
}

/**
 * Hourly PM2.5 for the last 7 days at a point (Copernicus CAMS model via Open-Meteo), in IST.
 * Used for each area's own weekly pattern. Cached for 6 hours in the Next.js data cache.
 */
export async function fetchPastPm25(lat: number, lng: number): Promise<HourlyPoint[]> {
  const url = new URL(BASE);
  url.searchParams.set('latitude', lat.toFixed(3));
  url.searchParams.set('longitude', lng.toFixed(3));
  url.searchParams.set('hourly', 'pm2_5');
  url.searchParams.set('past_days', '7');
  url.searchParams.set('forecast_days', '1');
  url.searchParams.set('timezone', 'Asia/Kolkata');
  try {
    const res = await fetch(url.toString(), {
      headers: { Accept: 'application/json' },
      next: { revalidate: 21600 },
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) return [];
    return parsePast(await res.json(), new Date());
  } catch {
    return [];
  }
}

/** Pure: keep points before the current IST hour (the past, not the forecast). */
export function parsePast(json: any, now: Date): HourlyPoint[] {
  const times: string[] = json?.hourly?.time ?? [];
  const values: (number | null)[] = json?.hourly?.pm2_5 ?? [];
  const istNow = new Date(now.getTime() + 5.5 * 3600 * 1000).toISOString().slice(0, 13);
  const out: HourlyPoint[] = [];
  times.forEach((t, i) => {
    const v = values[i];
    if (t.slice(0, 13) >= istNow) return;
    if (typeof v === 'number' && Number.isFinite(v) && v >= 0) out.push({ time: t, pm25: v });
  });
  return out;
}
