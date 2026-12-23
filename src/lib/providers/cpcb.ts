import {
  StationMeasurement,
  PollutantId,
  PollutantReading,
  DataFreshness,
} from '@/types/aqi';
import { AQIDataProvider, ProviderAttribution } from './types';
import { DELHI_NCR_STATIONS, StationMetadata } from '../fixtures/delhi-stations';
import { aggregateSubIndices, concentrationFromSubIndex } from '../aqi/calculator';
import { getAQICategory } from '../aqi/category';
import { CPCBRecordFixture } from '../fixtures/cpcb-sample';
import { calculateDistanceKm } from '../utils/geo';
import { feedWindow } from '../aqi/feed-window';

export const CPCB_ATTRIBUTION: ProviderAttribution = {
  dataset: 'Real time Air Quality Index from various locations',
  organization: 'Central Pollution Control Board (CPCB), Ministry of Environment, Forest and Climate Change',
  license: 'Government Open Data License - India (GODL)',
  licenseUrl: 'https://data.gov.in/government-open-data-license-india',
  datasetUrl: 'https://www.data.gov.in/catalog/real-time-air-quality-index',
};

// DATA_GOV_IN_ENDPOINT lets a local mock server stand in for the real API when testing pages offline.
const DATA_GOV_IN_ENDPOINT =
  process.env.DATA_GOV_IN_ENDPOINT || 'https://api.data.gov.in/resource/3b01bcb8-0b14-4abf-b6f2-c1bfd384ba69';

/**
 * Normalizes CPCB pollutant identifier to internal PollutantId.
 */
export function normalizePollutantId(raw: string): PollutantId | null {
  const clean = raw.trim().toUpperCase().replace(/[\s\-_]/g, '');
  if (clean === 'PM25' || clean === 'PM2.5') return 'pm25';
  if (clean === 'PM10') return 'pm10';
  if (clean === 'NO2') return 'no2';
  if (clean === 'SO2') return 'so2';
  if (clean === 'CO') return 'co';
  if (clean === 'OZONE' || clean === 'O3') return 'o3';
  if (clean === 'NH3') return 'nh3';
  return null;
}

/**
 * Parses "DD-MM-YYYY HH:MM:SS" string into standard Date.
 */
export function parseCPCBDate(dateStr: string): Date {
  const m = String(dateStr ?? '').trim().match(/^(\d{1,2})-(\d{1,2})-(\d{4})(?:\s+(\d{1,2}):(\d{2})(?::(\d{2}))?)?$/);
  // An unreadable time must never pass as "now", or an old reading would look live.
  if (!m) return new Date(0);
  const [, day, month, year, h = '0', min = '0', sec = '0'] = m;
  return new Date(Date.UTC(+year, +month - 1, +day, +h - 5, +min - 30, +sec)); // IST is UTC+5:30
}

/**
 * Calculates 4-tier data freshness based on observation timestamp.
 * - fresh: <= 1.5 hours (feeds publish hourly)
 * - delayed: 1 - 3 hours
 * - stale: > 3 hours
 * - unavailable: no valid timestamp
 */
export function getFreshnessStatus(date: Date, now: Date = new Date()): DataFreshness {
  const diffHours = (now.getTime() - date.getTime()) / (1000 * 60 * 60);
  if (isNaN(diffHours) || diffHours < -1) return 'unavailable'; // a clock up to an hour ahead is normal, more is an error
  if (diffHours <= 1.5) return 'fresh'; // hourly feeds are normally ~1h old when published
  if (diffHours <= 3) return 'delayed';
  return 'stale';
}

/**
 * Checks whether a measurement timestamp is older than the 2-hour freshness threshold.
 */
export function isMeasurementStale(date: Date, now: Date = new Date()): boolean {
  const TWO_HOURS_MS = 2 * 60 * 60 * 1000;
  return now.getTime() - date.getTime() > TWO_HOURS_MS;
}

/**
 * Matches a station string from the CPCB feed to our verified station registry.
 * Uses alphanumeric normalization, numeral standardization (Arabic vs Roman),
 * agency suffix removal, and alias lookup.
 * Does NOT fall back to arbitrary stations to avoid overwriting station identities.
 */
export function matchStationMetadata(stationName: string, city?: string): StationMetadata | null {
  if (!stationName) return null;

  const normalizeStr = (s: string) =>
    s
      .toLowerCase()
      .replace(/,\s*(delhi|noida|greater noida|gurugram|faridabad|ghaziabad)?[^,]*(dpcc|cpcb|uppcb|hspcb|iitm|imd|bmc|mpcb|wbpcb|kspcb)[^,]*/gi, '')
      .replace(/phase[- ]?ii\b/g, 'phase2')
      .replace(/phase[- ]?2\b/g, 'phase2')
      .replace(/\bsec(tor)?[- ]?(\d+[a-z]?)\b/g, 'sector$2')
      .replace(/[^a-z0-9]/g, '');

  const normFeed = normalizeStr(stationName);

  for (const station of DELHI_NCR_STATIONS) {
    const normName = normalizeStr(station.name);
    const normSlug = normalizeStr(station.slug);

    // Exact or bidirectional substring match
    if (
      normFeed === normName ||
      normFeed.includes(normName) ||
      normName.includes(normFeed) ||
      normFeed.includes(normSlug)
    ) {
      return station;
    }

    // Check station aliases
    if (station.aliases) {
      for (const alias of station.aliases) {
        const normAlias = normalizeStr(alias);
        if (
          normFeed === normAlias ||
          normFeed.includes(normAlias) ||
          normAlias.includes(normFeed)
        ) {
          return station;
        }
      }
    }
  }

  // Do NOT fall back to arbitrary city stations; unmatched stations must retain their own identity
  return null;
}

/** Delhi NCR bounding box used to drop the rest of India from the national feed. */
export function isInNCR(lat?: number, lng?: number): boolean {
  if (lat === undefined || lng === undefined || !Number.isFinite(lat) || !Number.isFinite(lng)) return false;
  return lat >= 28.15 && lat <= 29.05 && lng >= 76.7 && lng <= 77.85;
}

const NCR_CITY_NAMES = ['delhi', 'new delhi', 'noida', 'greater noida', 'gurugram', 'gurgaon', 'faridabad', 'ghaziabad'];

/** Keep only Delhi NCR rows from the national feed (by coordinates, else by city/name). */
export function filterNCRRecords(records: CPCBRecordFixture[]): CPCBRecordFixture[] {
  return records.filter((record) => {
    if (!record.station) return false;
    const la = record.latitude ? parseFloat(String(record.latitude)) : NaN;
    const lo = record.longitude ? parseFloat(String(record.longitude)) : NaN;
    if (Number.isFinite(la) && Number.isFinite(lo) && la !== 0 && lo !== 0) return isInNCR(la, lo);
    const cityOk = NCR_CITY_NAMES.includes((record.city || '').trim().toLowerCase());
    return cityOk || matchStationMetadata(record.station, record.city) !== null;
  });
}

const inIndia = (la: number, lo: number) => la >= 6 && la <= 37.5 && lo >= 67 && lo <= 98;

/** Rows with a station, a city and coordinates inside India. */
export function filterLocatedRecords(records: CPCBRecordFixture[]): CPCBRecordFixture[] {
  return records.filter(
    (r) => r.station && (r.city || '').trim() && inIndia(parseFloat(String(r.latitude)), parseFloat(String(r.longitude)))
  );
}

/** Rows for the given cities (feed city name, case-insensitive). Rows without usable coordinates are dropped so a station is never placed in the wrong city. */
export function filterCityRecords(records: CPCBRecordFixture[], cityNames: string[]): CPCBRecordFixture[] {
  const wanted = new Set(cityNames.map((c) => c.trim().toLowerCase()));
  return records.filter((record) => {
    if (!record.station || !wanted.has((record.city || '').trim().toLowerCase())) return false;
    const la = parseFloat(String(record.latitude));
    const lo = parseFloat(String(record.longitude));
    return Number.isFinite(la) && Number.isFinite(lo) && la !== 0 && lo !== 0;
  });
}

const escapeRe = (v: string) => v.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** "Bandra Kurla Complex, Mumbai - MPCB" -> "Bandra Kurla Complex" */
export function cleanStationName(raw: string, city?: string): string {
  const text = raw.trim();
  if (city) {
    const at = text.search(new RegExp(`\\s*,\\s*(?:new\\s+)?${escapeRe(city.trim())}(?![a-z])`, 'i'));
    if (at > 0) return text.slice(0, at).replace(/_/g, ', ').trim();
  }
  return text.replace(/,\s*[A-Za-z .]+\s*[-–]\s*[A-Za-z0-9_ ]+\s*$/, '').replace(/_/g, ', ').trim() || text;
}

const cityKey = (city: string) => city.trim().toLowerCase().replace(/^new delhi$/, 'delhi').replace(/^gurgaon$/, 'gurugram');

/** Letters and digits only, with sector/phase numbers written one way, so "Okhla Phase II" equals "Okhla Phase-2". */
function nameKey(name: string, city: string): string {
  return name
    .toLowerCase()
    .replace(/\bphase[- ]*(ii|2)\b/g, 'phase2')
    .replace(new RegExp(`,\\s*(?:new\\s+)?${escapeRe(city.toLowerCase())}.*$`), '')
    .replace(/[^a-z0-9]/g, '');
}

interface FeedStation {
  stationName: string;
  city: string;
  latitude?: number;
  longitude?: number;
}

/**
 * Pairs feed stations with our registry, one to one. The full name in the same city decides; a loose or
 * nearest match used to hand one station's reading to another ("NSIT Dwarka" to Dwarka Sector 8, "Vasundhara
 * Enclave" in Delhi to Vasundhara in Ghaziabad, and Teri Gram and Gwal Pahari to each other). Only a renamed
 * station standing within 300 m of a registry entry nobody claimed by name is matched by position.
 */
export function assignRegistry(feed: Map<string, FeedStation>): Map<string, StationMetadata> {
  const out = new Map<string, StationMetadata>();
  const taken = new Set<string>();
  const claim = (meta: StationMetadata, names: string[]) => {
    const keys = new Set(names.map((n) => nameKey(n, meta.city)));
    for (const [key, f] of feed) {
      if (taken.has(meta.id) || out.has(key) || cityKey(f.city) !== cityKey(meta.city)) continue;
      if (!keys.has(nameKey(cleanStationName(f.stationName, f.city), f.city))) continue;
      out.set(key, meta);
      taken.add(meta.id);
    }
  };
  // Full names first, so "Burari Crossing" is settled before its short slug "burari" could claim "Burari"
  for (const meta of DELHI_NCR_STATIONS) claim(meta, [meta.name, ...(meta.aliases ?? [])]);
  for (const meta of DELHI_NCR_STATIONS) claim(meta, [meta.slug]);
  for (const [key, f] of feed) {
    if (out.has(key) || !f.latitude || !f.longitude) continue;
    const near = DELHI_NCR_STATIONS.filter((m) => !taken.has(m.id) && cityKey(m.city) === cityKey(f.city))
      .map((m) => ({ m, d: calculateDistanceKm(f.latitude!, f.longitude!, m.latitude, m.longitude) }))
      .sort((x, y) => x.d - y.d)[0];
    if (!near || near.d > 0.3) continue;
    out.set(key, near.m);
    taken.add(near.m.id);
  }
  return out;
}

/** After a 429 this instance leaves the feed alone for a minute; asking again at once only extends the limit. */
const RATE_LIMIT_PAUSE_MS = 60_000;
let pausedUntil = 0;

export class CPCBProvider implements AQIDataProvider {
  readonly id = 'cpcb';
  readonly name = 'CPCB Official (data.gov.in)';
  readonly attribution = CPCB_ATTRIBUTION;

  private apiKey: string | undefined;

  constructor(apiKey?: string) {
    this.apiKey = apiKey || process.env.DATA_GOV_IN_API_KEY;
  }

  isConfigured(): boolean {
    return Boolean(this.apiKey && this.apiKey.trim().length > 0);
  }

  /**
   * The whole national feed, paged. Every caller in the same feed window uses the same request, so
   * Next's data cache serves later callers (other cities, the NCR board) without another upstream request.
   */
  private async fetchAllRecords(): Promise<CPCBRecordFixture[]> {
    return (await this.fetchRecordPages()).records;
  }

  private async fetchRecordPages(): Promise<{ records: CPCBRecordFixture[]; complete: boolean }> {
    if (!this.isConfigured()) {
      throw new Error(
        'CPCBProvider: DATA_GOV_IN_API_KEY is not configured. Register at data.gov.in to obtain a free API key.'
      );
    }

    if (Date.now() < pausedUntil) throw new Error('CPCB API error: paused after HTTP 429');

    // The feed is national (~3-4k rows). Page through it so no station is silently cut off.
    const PAGE = 1000;
    const records: CPCBRecordFixture[] = [];
    for (let offset = 0; offset < 8000; offset += PAGE) {
      const url = new URL(DATA_GOV_IN_ENDPOINT);
      url.searchParams.set('api-key', this.apiKey!);
      url.searchParams.set('format', 'json');
      url.searchParams.set('limit', String(PAGE));
      url.searchParams.set('offset', String(offset));

      let response: Response | null = null;
      let lastErr: unknown = null;
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          response = await fetch(url.toString(), {
            // The window header is part of Next's data-cache key: callers in the same 10-minute window
            // share one download, and a new window always downloads the live feed. revalidate is longer
            // than a window, so a cached copy is never served stale inside its own window.
            headers: { Accept: 'application/json', 'User-Agent': 'AirScope-India/1.0', 'X-Feed-Window': feedWindow() },
            next: { revalidate: 1800 },
            signal: AbortSignal.timeout(45000),
          });
          if (response.ok) break;
          lastErr = new Error(`HTTP ${response.status}`);
          if (response.status === 429) {
            // The limit is per second as well as per minute: one short wait is often enough
            if (attempt > 0) pausedUntil = Date.now() + RATE_LIMIT_PAUSE_MS;
          } else if (response.status < 500) break; // other 4xx: no point retrying
        } catch (e) {
          lastErr = e;
        }
        if (attempt === 0) await new Promise((r) => setTimeout(r, response?.status === 429 ? 3000 : 1500));
      }
      if (!response || !response.ok) {
        if (records.length > 0) return { records, complete: false }; // keep what we have
        console.error('[cpcb] fetch failed after retries:', lastErr);
        throw new Error(`CPCB API error: ${(lastErr as Error)?.message || 'fetch failed'}`);
      }
      const data = await response.json();
      const page: CPCBRecordFixture[] = data.records || [];
      records.push(...page);
      const total = Number(data.total ?? data.count ?? 0);
      if (page.length < PAGE || (total && records.length >= total)) break;
    }
    return { records, complete: true };
  }

  async fetchStations(): Promise<StationMeasurement[]> {
    return this.normalizeRecords(filterNCRRecords(await this.fetchAllRecords()));
  }

  /** Every station in India, under the feed's own city names. `complete` is false when a page of the feed failed. */
  async fetchAllIndiaStations(): Promise<{ stations: StationMeasurement[]; complete: boolean }> {
    const { records, complete } = await this.fetchRecordPages();
    return { stations: this.normalizeRecords(filterLocatedRecords(records), { matchRegistry: false }), complete };
  }

  /** Stations of other cities, picked by the feed's own city name. Never matched to the NCR registry. */
  async fetchCityStations(cityNames: string[]): Promise<StationMeasurement[]> {
    return this.normalizeRecords(filterCityRecords(await this.fetchAllRecords(), cityNames), { matchRegistry: false });
  }

  /**
   * Normalizes an array of raw CPCB records into clean StationMeasurement objects.
   */
  normalizeRecords(records: CPCBRecordFixture[], opts: { matchRegistry?: boolean } = {}): StationMeasurement[] {
    const matchRegistry = opts.matchRegistry !== false;
    const stationsMap = new Map<string, {
      stationName: string;
      city: string;
      state: string;
      lastUpdate: string;
      latitude?: number;
      longitude?: number;
      pollutants: Partial<Record<PollutantId, { avg: number; min: number; max: number; unit: string }>>;
    }>();

    for (const record of records) {
      if (!record.station) continue;
      const stationKey = record.station.trim();
      const pollutantId = normalizePollutantId(record.pollutant_id);

      const rawAvg = (record as any).avg_value ?? (record as any).pollutant_avg;
      const rawMin = (record as any).min_value ?? (record as any).pollutant_min;
      const rawMax = (record as any).max_value ?? (record as any).pollutant_max;
      const rawLat = record.latitude ? parseFloat(String(record.latitude)) : undefined;
      const rawLng = record.longitude ? parseFloat(String(record.longitude)) : undefined;

      if (!stationsMap.has(stationKey)) {
        stationsMap.set(stationKey, {
          stationName: stationKey,
          city: record.city?.trim() || 'Delhi',
          state: record.state?.trim() || 'Delhi',
          lastUpdate: record.last_update,
          latitude: rawLat,
          longitude: rawLng,
          pollutants: {},
        });
      }

      if (pollutantId && rawAvg !== undefined && rawAvg !== null && rawAvg !== '') {
        // The feed's min/avg/max are CPCB sub-indices (0-500), not concentrations: the dataset is the
        // "Real time Air Quality Index", its station AQI is the highest of them, and on Dec 15, 2026 at
        // about 8 AM they averaged 189 across Delhi while CPCB reported Delhi's AQI as 185. Reading them as
        // µg/m³ nearly doubled every AQI, and turned CO sub-indices like 30 into "30 mg/m³".
        const numAvg = parseFloat(String(rawAvg));
        if (!isNaN(numAvg) && numAvg >= 0 && numAvg <= 500) {
          const station = stationsMap.get(stationKey)!;
          station.pollutants[pollutantId] = {
            avg: numAvg,
            min: rawMin ? parseFloat(String(rawMin)) : numAvg,
            max: rawMax ? parseFloat(String(rawMax)) : numAvg,
            unit: (record as any).pollutant_unit || 'µg/m3',
          };
        }
      }
    }

    const now = new Date();
    const results: StationMeasurement[] = [];
    const registry = matchRegistry ? assignRegistry(stationsMap) : new Map<string, StationMetadata>();
    const usedIds = new Set<string>([...registry.values()].map((m) => m.id));

    for (const [stationKey, stationData] of stationsMap) {
      const metadata = registry.get(stationKey) ?? null;
      const lat = stationData.latitude || metadata?.latitude || 28.6139;
      const lng = stationData.longitude || metadata?.longitude || 77.2090;
      const cleanCity = metadata?.city || stationData.city || 'Delhi';
      const cleanState = metadata?.state || stationData.state || 'Delhi';

      const updateDate = parseCPCBDate(stationData.lastUpdate);
      const isStale = isMeasurementStale(updateDate, now);
      const freshnessStatus = getFreshnessStatus(updateDate, now);

      // Build pollutant readings: the feed gives sub-indices, concentrations are derived from them
      const feedSubIndices: Partial<Record<PollutantId, number | null>> = {};
      const fullPollutants: Record<PollutantId, PollutantReading> = {
        pm25: { id: 'pm25', name: 'Fine Particles', formula: 'PM2.5', value: null, unit: 'µg/m³', subIndex: null, isAvailable: false, pollutantStatus: 'not_monitored' },
        pm10: { id: 'pm10', name: 'Coarse Particles', formula: 'PM10', value: null, unit: 'µg/m³', subIndex: null, isAvailable: false, pollutantStatus: 'not_monitored' },
        no2: { id: 'no2', name: 'Nitrogen Dioxide', formula: 'NO₂', value: null, unit: 'µg/m³', subIndex: null, isAvailable: false, pollutantStatus: 'not_monitored' },
        so2: { id: 'so2', name: 'Sulphur Dioxide', formula: 'SO₂', value: null, unit: 'µg/m³', subIndex: null, isAvailable: false, pollutantStatus: 'not_monitored' },
        co: { id: 'co', name: 'Carbon Monoxide', formula: 'CO', value: null, unit: 'mg/m³', subIndex: null, isAvailable: false, pollutantStatus: 'not_monitored' },
        o3: { id: 'o3', name: 'Ozone', formula: 'O₃', value: null, unit: 'µg/m³', subIndex: null, isAvailable: false, pollutantStatus: 'not_monitored' },
        nh3: { id: 'nh3', name: 'Ammonia', formula: 'NH₃', value: null, unit: 'µg/m³', subIndex: null, isAvailable: false, pollutantStatus: 'not_monitored' },
      };

      for (const [pId, pData] of Object.entries(stationData.pollutants)) {
        const id = pId as PollutantId;
        if (pData) {
          const sub = Math.round(pData.avg);
          feedSubIndices[id] = sub;
          const val = concentrationFromSubIndex(id, sub);
          fullPollutants[id] = {
            ...fullPollutants[id],
            value: val,
            subIndex: sub,
            min: concentrationFromSubIndex(id, pData.min) ?? undefined,
            max: concentrationFromSubIndex(id, pData.max) ?? undefined,
            avg: val ?? undefined,
            isAvailable: true,
            pollutantStatus: 'available',
          };
        }
      }

      // Calculate NAQI
      const aqiResult = aggregateSubIndices(feedSubIndices);
      const category = getAQICategory(aqiResult.aqi);

      let qualityStatus: StationMeasurement['dataQualityStatus'] = 'active';
      if (isStale) {
        qualityStatus = 'stale';
      } else if (!aqiResult.isSufficient) {
        qualityStatus = 'insufficient_data';
      }

      const stationStatus = aqiResult.activeCount > 0
        ? (isStale ? 'delayed' : 'reporting')
        : 'not_reporting';

      // Clean ID and human-friendly name
      let id = metadata?.id;
      let displayName = metadata?.name;
      if (!id) {
        const cleanName = stationData.stationName
          .replace(/,\s*.*$/g, '')
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '');
        const slugCity = cleanCity.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
        id = `station-${slugCity}-${cleanName}`;
      }
      const agency =
        metadata?.agency || stationData.stationName.match(/[-–]\s*([A-Za-z][A-Za-z .]*?)\s*$/)?.[1] || 'CPCB';
      if (!metadata) {
        // Two agencies can run stations with the same name (Pusa has an IMD and a DPCC one)
        const base = id;
        if (usedIds.has(id)) id = `${base}-${agency.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
        for (let n = 2; usedIds.has(id); n++) id = `${base}-${n}`;
        usedIds.add(id);
      }
      if (!displayName) displayName = cleanStationName(stationData.stationName, stationData.city);

      results.push({
        id,
        name: displayName,
        city: cleanCity,
        state: cleanState,
        latitude: lat,
        longitude: lng,
        aqi: aqiResult.aqi,
        aqiStandard: 'IN_NAQI',
        category,
        prominentPollutant: aqiResult.prominentPollutant,
        pollutants: fullPollutants,
        lastUpdated: updateDate.toISOString(),
        fetchedAt: now.toISOString(),
        isStale,
        freshnessStatus,
        stationStatus,
        source: 'CPCB via data.gov.in',
        agency,
        address: metadata?.address || `${displayName}, ${cleanCity}, ${cleanState}`,
        dataQualityStatus: qualityStatus,
      });
    }

    return results;
  }
}
