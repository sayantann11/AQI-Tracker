import type { AQIApiResponse, AQICategoryInfo, AQICategoryId, PollutantId, PollutantReading } from '@/types/aqi';
import { AQI_CATEGORIES } from './category';

/**
 * Smaller copy of the live response for the homepage HTML. Category objects and pollutant names,
 * formulas and units are the same static text for every station, so they are replaced by their id
 * and put back in the browser. Anything that differs from the static table is kept as it is, so the
 * round trip never changes the data.
 */
export const POLLUTANT_META: Record<PollutantId, { name: string; formula: string; unit: string }> = {
  pm25: { name: 'Fine Particles', formula: 'PM2.5', unit: 'µg/m³' },
  pm10: { name: 'Coarse Particles', formula: 'PM10', unit: 'µg/m³' },
  no2: { name: 'Nitrogen Dioxide', formula: 'NO₂', unit: 'µg/m³' },
  so2: { name: 'Sulphur Dioxide', formula: 'SO₂', unit: 'µg/m³' },
  co: { name: 'Carbon Monoxide', formula: 'CO', unit: 'mg/m³' },
  o3: { name: 'Ozone', formula: 'O₃', unit: 'µg/m³' },
  nh3: { name: 'Ammonia', formula: 'NH₃', unit: 'µg/m³' },
};

type CompactCategory = AQICategoryInfo | AQICategoryId;
/** [value, subIndex, min, max] of a normal reading, plus avg where it differs from the value. */
type ReadingTuple = [number, number, number, number, number?];
/** 0 stands for a pollutant the station does not measure. */
type CompactReading = PollutantReading | Omit<PollutantReading, 'name' | 'formula' | 'unit'> | ReadingTuple | 0;

export interface CompactResponse {
  compact: 1;
  data: Omit<AQIApiResponse, 'stations' | 'cities'> & {
    stations: Array<Record<string, unknown>>;
    cities: Array<Record<string, unknown>>;
  };
}

const sameJson = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

function packCategory(c: AQICategoryInfo): CompactCategory {
  const std = AQI_CATEGORIES[c.id];
  return std && sameJson(std, c) ? c.id : c;
}
const unpackCategory = (c: CompactCategory): AQICategoryInfo => (typeof c === 'string' ? AQI_CATEGORIES[c] : c);

const notMonitored = (id: PollutantId): PollutantReading => ({
  id,
  ...POLLUTANT_META[id],
  value: null,
  subIndex: null,
  isAvailable: false,
  pollutantStatus: 'not_monitored',
});
const fromTuple = (id: PollutantId, [value, subIndex, min, max, avg = value]: ReadingTuple): PollutantReading => ({
  id,
  ...POLLUTANT_META[id],
  value,
  subIndex,
  isAvailable: true,
  pollutantStatus: 'available',
  min,
  max,
  avg,
});
const isNumber = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
/** Same fields and values, whatever order they were written in */
const sameReading = (a: PollutantReading, b: PollutantReading) => {
  const keys = Object.keys(a) as Array<keyof PollutantReading>;
  return keys.length === Object.keys(b).length && keys.every((k) => a[k] === b[k]);
};

function packReading(r: PollutantReading): CompactReading {
  const meta = POLLUTANT_META[r.id];
  if (!meta || r.name !== meta.name || r.formula !== meta.formula || r.unit !== meta.unit) return r;
  if (sameReading(r, notMonitored(r.id))) return 0;
  if (isNumber(r.value) && isNumber(r.subIndex) && isNumber(r.min) && isNumber(r.max) && isNumber(r.avg)) {
    const tuple: ReadingTuple = [r.value, r.subIndex, r.min, r.max];
    if (r.avg !== r.value) tuple.push(r.avg);
    if (sameReading(r, fromTuple(r.id, tuple))) return tuple;
  }
  const rest: Partial<PollutantReading> = { ...r };
  delete rest.name;
  delete rest.formula;
  delete rest.unit;
  return rest as CompactReading;
}
function unpackReading(id: PollutantId, r: CompactReading): PollutantReading {
  if (r === 0) return notMonitored(id);
  if (Array.isArray(r)) return fromTuple(id, r);
  if ('name' in r) return r as PollutantReading;
  const meta = POLLUTANT_META[r.id];
  return { ...r, name: meta.name, formula: meta.formula, unit: meta.unit } as PollutantReading;
}

export function compactResponse(d: AQIApiResponse): CompactResponse {
  return {
    compact: 1,
    data: {
      ...d,
      stations: d.stations.map((s) => ({
        ...s,
        category: packCategory(s.category),
        pollutants: Object.fromEntries(Object.entries(s.pollutants ?? {}).map(([k, r]) => [k, packReading(r as PollutantReading)])),
      })),
      cities: d.cities.map((c) => ({ ...c, dominantCategory: packCategory(c.dominantCategory) })),
    },
  };
}

export function expandResponse(c: CompactResponse | null): AQIApiResponse | null {
  if (!c) return null;
  const d = c.data;
  return {
    ...d,
    stations: d.stations.map((s) => ({
      ...s,
      category: unpackCategory(s.category as CompactCategory),
      pollutants: Object.fromEntries(
        Object.entries((s.pollutants ?? {}) as Record<string, CompactReading>).map(([k, r]) => [k, unpackReading(k as PollutantId, r)])
      ),
    })),
    cities: d.cities.map((x) => ({ ...x, dominantCategory: unpackCategory(x.dominantCategory as CompactCategory) })),
  } as unknown as AQIApiResponse;
}
