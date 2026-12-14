import { StationMeasurement, PollutantId, PollutantReading } from '@/types/aqi';
import { AQIDataProvider, ProviderAttribution } from './types';
import { calculateNationalAQI, calculateSubIndex } from '../aqi/calculator';
import { getAQICategory } from '../aqi/category';
import { matchStationWithin } from '../utils/geo';
import { parseStationName, inferCity, stateForCity } from '../utils/station-names';

export const OPENAQ_ATTRIBUTION: ProviderAttribution = {
  dataset: 'OpenAQ Real-time Air Quality Data',
  organization: 'OpenAQ and contributing government monitoring networks',
  license: 'Per-provider open data terms (see OpenAQ)',
  licenseUrl: 'https://docs.openaq.org/about/about',
  datasetUrl: 'https://openaq.org',
};

const OPENAQ_BASE_URL = 'https://api.openaq.org/v3';
// bbox = min_lon,min_lat,max_lon,max_lat  (Delhi NCR)
const NCR_BBOX = '76.7,28.15,77.8,29.0';
const MAX_AGE_MS = 12 * 60 * 60 * 1000;

/*
 * OpenAQ free tier: 60 requests/minute and 2,000/hour per API key, and repeated HTTP 429s get the key
 * suspended. OpenAQ is only our backup feed, so we spend little of that budget:
 *  - at most one refresh per REFRESH_INTERVAL_MS per server process, whether the last one worked or not
 *  - the monitor list is fetched once every LOCATIONS_TTL_MS, then MAX_LOCATIONS "latest" calls per refresh
 *  - every response's x-ratelimit-* headers are read; when the budget runs low, or on a 429, all
 *    OpenAQ calls pause until the window resets (no retries, no further requests in the meantime)
 */
const MAX_LOCATIONS = 25;
const CONCURRENCY = 5;
const REFRESH_INTERVAL_MS = 10 * 60 * 1000;
const LOCATIONS_TTL_MS = 6 * 60 * 60 * 1000;
/** Pause once this few requests are left in the current window (headroom for other instances on the same key). */
const RESERVE_REQUESTS = 10;
const DEFAULT_BACKOFF_S = 60;
/** A rejected key (401/403) is not retried for this long. */
const AUTH_BACKOFF_S = 30 * 60;
/** Responses older than this came from Next's data cache; their rate-limit headers are out of date. */
const HEADER_MAX_AGE_MS = 30 * 1000;

export class OpenAQRateLimitError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'OpenAQRateLimitError';
  }
}

interface OpenAQState {
  /** No OpenAQ request is sent before this time (ms). */
  pausedUntil: number;
  lastAttemptAt: number;
  lastStations: StationMeasurement[] | null;
  inflight: Promise<StationMeasurement[]> | null;
  locations: { at: number; rows: any[] } | null;
}

// Module-level: shared by every OpenAQProvider in this server process.
const state: OpenAQState = { pausedUntil: 0, lastAttemptAt: 0, lastStations: null, inflight: null, locations: null };

/** For tests only. */
export function resetOpenAQState(): void {
  Object.assign(state, { pausedUntil: 0, lastAttemptAt: 0, lastStations: null, inflight: null, locations: null });
}

function pauseFor(seconds: number): void {
  state.pausedUntil = Math.max(state.pausedUntil, Date.now() + seconds * 1000);
}

/**
 * Read OpenAQ's rate-limit headers. x-ratelimit-reset is the number of seconds until the window resets.
 * Returns null when the headers are missing.
 */
export function readRateLimit(headers: Headers): { remaining: number; resetSeconds: number } | null {
  const remaining = Number(headers.get('x-ratelimit-remaining'));
  const reset = Number(headers.get('x-ratelimit-reset'));
  if (headers.get('x-ratelimit-remaining') === null || !Number.isFinite(remaining)) return null;
  return { remaining, resetSeconds: Number.isFinite(reset) && reset > 0 ? reset : DEFAULT_BACKOFF_S };
}

/** Seconds to wait after a 429: Retry-After, else x-ratelimit-reset, else a minute. */
export function backoffSeconds(headers: Headers): number {
  const retryAfter = Number(headers.get('retry-after'));
  if (Number.isFinite(retryAfter) && retryAfter > 0) return retryAfter;
  // A 429 may carry x-ratelimit-reset without x-ratelimit-remaining, so read the reset header on its own.
  const reset = Number(headers.get('x-ratelimit-reset'));
  return Number.isFinite(reset) && reset > 0 ? reset : DEFAULT_BACKOFF_S;
}

const PARAM_MAP: Record<string, PollutantId> = {
  pm25: 'pm25', pm10: 'pm10', no2: 'no2', so2: 'so2', co: 'co', o3: 'o3', nh3: 'nh3',
};

/** Convert a raw OpenAQ value to the unit used by the CPCB breakpoints (µg/m³; CO in mg/m³). */
export function convertToCpcbUnit(pid: PollutantId, value: number, units: string | undefined): number | null {
  if (!Number.isFinite(value) || value < 0) return null;
  const u = (units || '').toLowerCase().replace('µ', 'u');
  let v = value;
  if (u === 'ppm') {
    const factor: Partial<Record<PollutantId, number>> = { no2: 1880, so2: 2620, o3: 1960, nh3: 696, co: 1.145 };
    v = value * (factor[pid] ?? 1);
  } else if (u === 'ppb') {
    const factor: Partial<Record<PollutantId, number>> = { no2: 1.88, so2: 2.62, o3: 1.96, nh3: 0.696, co: 0.001145 };
    v = value * (factor[pid] ?? 1);
  } else if (pid === 'co' && (u.startsWith('ug') || u === '')) {
    v = value / 1000; // µg/m³ -> mg/m³
  }
  if (pid === 'co') return v > 200 ? null : Math.round(v * 100) / 100;
  if (v > 5000) return null;
  return Math.round(v * 10) / 10;
}

function emptyPollutants(): Record<PollutantId, PollutantReading> {
  return {
    pm25: { id: 'pm25', name: 'Fine Particles', formula: 'PM2.5', value: null, unit: 'µg/m³', subIndex: null, isAvailable: false, pollutantStatus: 'not_monitored' },
    pm10: { id: 'pm10', name: 'Coarse Particles', formula: 'PM10', value: null, unit: 'µg/m³', subIndex: null, isAvailable: false, pollutantStatus: 'not_monitored' },
    no2: { id: 'no2', name: 'Nitrogen Dioxide', formula: 'NO₂', value: null, unit: 'µg/m³', subIndex: null, isAvailable: false, pollutantStatus: 'not_monitored' },
    so2: { id: 'so2', name: 'Sulphur Dioxide', formula: 'SO₂', value: null, unit: 'µg/m³', subIndex: null, isAvailable: false, pollutantStatus: 'not_monitored' },
    co: { id: 'co', name: 'Carbon Monoxide', formula: 'CO', value: null, unit: 'mg/m³', subIndex: null, isAvailable: false, pollutantStatus: 'not_monitored' },
    o3: { id: 'o3', name: 'Ozone', formula: 'O₃', value: null, unit: 'µg/m³', subIndex: null, isAvailable: false, pollutantStatus: 'not_monitored' },
    nh3: { id: 'nh3', name: 'Ammonia', formula: 'NH₃', value: null, unit: 'µg/m³', subIndex: null, isAvailable: false, pollutantStatus: 'not_monitored' },
  };
}

export class OpenAQProvider implements AQIDataProvider {
  readonly id = 'openaq';
  readonly name = 'OpenAQ v3';
  readonly attribution = OPENAQ_ATTRIBUTION;
  private apiKey: string | undefined;

  constructor(apiKey?: string) {
    this.apiKey = apiKey || process.env.OPENAQ_API_KEY;
  }

  isConfigured(): boolean {
    return Boolean(this.apiKey && this.apiKey.trim().length > 0);
  }

  private async get(path: string, params: Record<string, string>): Promise<any> {
    const now = Date.now();
    if (now < state.pausedUntil) {
      throw new OpenAQRateLimitError(`OpenAQ paused for ${Math.ceil((state.pausedUntil - now) / 1000)}s to stay within its rate limit`);
    }
    const url = new URL(`${OPENAQ_BASE_URL}${path}`);
    for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
    const res = await fetch(url.toString(), {
      headers: { 'X-API-Key': this.apiKey!, Accept: 'application/json' },
      next: { revalidate: 600 }, // data cache keeps ISR pages static
      signal: AbortSignal.timeout(15000),
    });

    if (res.status === 429) {
      pauseFor(backoffSeconds(res.headers));
      throw new OpenAQRateLimitError(`OpenAQ HTTP 429 on ${path}`);
    }
    if (res.status === 401 || res.status === 403) {
      pauseFor(AUTH_BACKOFF_S);
      throw new Error(`OpenAQ HTTP ${res.status} on ${path} (key rejected; paused ${AUTH_BACKOFF_S / 60} min)`);
    }

    // Only trust the budget headers on a live response, not on one replayed from the data cache.
    const sentAt = Date.parse(res.headers.get('date') || '');
    const live = !Number.isFinite(sentAt) || Date.now() - sentAt < HEADER_MAX_AGE_MS;
    const limit = live ? readRateLimit(res.headers) : null;
    if (limit && limit.remaining <= RESERVE_REQUESTS) pauseFor(limit.resetSeconds);

    if (!res.ok) throw new Error(`OpenAQ HTTP ${res.status} on ${path}`);
    return res.json();
  }

  /**
   * Latest readings for NCR monitors. Hits OpenAQ at most once per REFRESH_INTERVAL_MS per process;
   * calls in between get the last result (or the last error), so a failing refresh is never retried in a loop.
   */
  async fetchStations(): Promise<StationMeasurement[]> {
    if (!this.isConfigured()) throw new Error('OPENAQ_API_KEY is not configured');
    if (state.inflight) return state.inflight;
    if (Date.now() - state.lastAttemptAt < REFRESH_INTERVAL_MS) {
      if (state.lastStations) return state.lastStations;
      throw new Error('OpenAQ skipped: the last refresh failed less than 10 minutes ago');
    }
    state.lastAttemptAt = Date.now();
    state.inflight = this.refreshStations()
      .then((rows) => {
        state.lastStations = rows.length > 0 ? rows : null;
        return rows;
      })
      .catch((err) => {
        state.lastStations = null;
        throw err;
      })
      .finally(() => {
        state.inflight = null;
      });
    return state.inflight;
  }

  private async listLocations(): Promise<any[]> {
    if (state.locations && Date.now() - state.locations.at < LOCATIONS_TTL_MS) return state.locations.rows;
    const list = await this.get('/locations', { bbox: NCR_BBOX, limit: '1000', monitor: 'true' });
    const rows: any[] = list.results || [];
    state.locations = { at: Date.now(), rows };
    return rows;
  }

  private async refreshStations(): Promise<StationMeasurement[]> {
    const now = Date.now();
    const locations: any[] = (await this.listLocations())
      .filter((l: any) => l?.coordinates && l.isMonitor !== false)
      .filter((l: any) => {
        const last = l.datetimeLast?.utc ? Date.parse(l.datetimeLast.utc) : NaN;
        return Number.isFinite(last) && now - last <= MAX_AGE_MS;
      })
      .sort((a: any, b: any) => Date.parse(b.datetimeLast.utc) - Date.parse(a.datetimeLast.utc))
      .slice(0, MAX_LOCATIONS);

    const out: StationMeasurement[] = [];
    for (let i = 0; i < locations.length; i += CONCURRENCY) {
      if (Date.now() < state.pausedUntil) break; // budget low or 429: stop, keep what we have
      const chunk = locations.slice(i, i + CONCURRENCY);
      const settled = await Promise.allSettled(
        chunk.map(async (loc) => {
          const latest = await this.get(`/locations/${loc.id}/latest`, { limit: '100' });
          return this.normalizeLocation(loc, latest.results || []);
        })
      );
      for (const s of settled) {
        if (s.status === 'fulfilled' && s.value) out.push(s.value);
        else if (s.status === 'rejected') console.warn('[aqi] OpenAQ latest failed:', s.reason?.message || s.reason);
      }
    }
    return out;
  }

  /** Pure function: easy to unit-test without network. */
  normalizeLocation(loc: any, latestRows: any[]): StationMeasurement | null {
    const sensorById = new Map<number, any>();
    for (const s of loc.sensors || []) sensorById.set(s.id, s);

    const conc: Partial<Record<PollutantId, number | null>> = {};
    const pollutants = emptyPollutants();
    let latest = 0;

    for (const row of latestRows) {
      const sensor = sensorById.get(row.sensorsId);
      const pname = String(sensor?.parameter?.name || '').toLowerCase();
      const pid = PARAM_MAP[pname];
      if (!pid || typeof row.value !== 'number') continue;
      const t = Date.parse(row.datetime?.utc || '');
      if (!Number.isFinite(t) || Date.now() - t > MAX_AGE_MS) continue;
      const v = convertToCpcbUnit(pid, row.value, sensor?.parameter?.units);
      if (v === null) continue;
      conc[pid] = v;
      pollutants[pid] = {
        ...pollutants[pid], value: v, subIndex: calculateSubIndex(pid, v),
        isAvailable: true, pollutantStatus: 'available', avg: v,
      };
      if (t > latest) latest = t;
    }
    if (latest === 0) return null;

    const lat = loc.coordinates.latitude;
    const lng = loc.coordinates.longitude;
    const meta = matchStationWithin(lat, lng, 1.2);
    const parsed = parseStationName(String(loc.name || ''));
    const city = meta?.city || inferCity(parsed.cityHint, lat, lng);
    const aqiResult = calculateNationalAQI(conc);
    const updated = new Date(latest);
    const ageH = (Date.now() - latest) / 3600000;
    const stale = ageH > 2;

    return {
      id: meta?.id || `openaq-${loc.id}`,
      name: meta?.name || parsed.name || 'Delhi NCR station',
      city,
      state: meta?.state || stateForCity(city),
      latitude: lat,
      longitude: lng,
      aqi: aqiResult.aqi,
      aqiStandard: 'IN_NAQI',
      category: getAQICategory(aqiResult.aqi),
      prominentPollutant: aqiResult.prominentPollutant,
      pollutants,
      lastUpdated: updated.toISOString(),
      fetchedAt: new Date().toISOString(),
      isStale: stale,
      freshnessStatus: ageH <= 1.5 ? 'fresh' : ageH <= 3 ? 'delayed' : 'stale',
      stationStatus: aqiResult.activeCount > 0 ? (stale ? 'delayed' : 'reporting') : 'not_reporting',
      source: 'OpenAQ (government monitor)',
      agency: meta?.agency || parsed.agency || undefined,
      address: meta?.address,
      dataQualityStatus: stale ? 'stale' : aqiResult.isSufficient ? 'active' : 'insufficient_data',
    };
  }
}
