import { unstable_cache } from 'next/cache';
import { readHours, type GridCell, type HourlySeries, type OmModel } from './om-files';

/** Copernicus CAMS global air quality model: 0.4° grid, hourly, about 5 days ahead, updated every 12 hours. */
const CAMS: OmModel = { folder: 'cams_global', chunkHours: 217 };
const STEP = 0.4;
const HOUR_MS = 3600_000;

export type CamsVariable = 'pm2_5' | 'pm10' | 'carbon_monoxide' | 'nitrogen_dioxide' | 'sulphur_dioxide' | 'ozone';
export type CamsSeries = HourlySeries;

export const gridCell = (lat: number, lng: number): GridCell => ({
  y: Math.round((lat + 90) / STEP),
  x: Math.round((lng + 180) / STEP) % 900,
});

/** Hourly concentrations for each cell from `from` to `to` (hours since 1970, UTC). */
export async function readCams(variable: CamsVariable, cells: GridCell[], from: number, to: number, timeoutMs?: number): Promise<CamsSeries[]> {
  const series = await readHours(CAMS, variable, cells, from, to, timeoutMs);
  return series.map((s) => ({ ...s, values: s.values.map((v) => (v !== null && v >= 0 ? v : null)) }));
}

export const hourNow = (now = Date.now()) => Math.floor(now / HOUR_MS);

/**
 * PM2.5 for the last 8 days and the next 2 at a place. The model updates every 12 hours and every place in a grid
 * cell shares the entry, so the whole site needs only a few hundred small reads a day.
 */
const pm25Cell = unstable_cache(
  async (y: number, x: number): Promise<CamsSeries> => {
    const h = hourNow();
    const [series] = await readCams('pm2_5', [{ y, x }], h - 8 * 24, h + 2 * 24);
    if (series.values.every((v) => v === null)) throw new Error('CAMS_EMPTY');
    return series;
  },
  ['cams-pm25-v1'],
  { revalidate: 3 * 3600 }
);

export function pm25Series(lat: number, lng: number): Promise<CamsSeries> {
  const { y, x } = gridCell(lat, lng);
  return pm25Cell(y, x);
}

const NOW_VARIABLES: CamsVariable[] = ['pm10', 'pm2_5', 'carbon_monoxide', 'nitrogen_dioxide', 'sulphur_dioxide', 'ozone'];

/** The model's values for one hour, plus that hour as `time` ("2026-12-23T08:00", UTC). Gases are in µg/m³. */
export type CamsNow = Partial<Record<CamsVariable, number | null>> & { time: string };

const nowCells = unstable_cache(
  async (cells: GridCell[], hour: number): Promise<CamsNow[]> => {
    const byVariable = await Promise.all(NOW_VARIABLES.map((v) => readCams(v, cells, hour, hour, 15_000)));
    const time = new Date(hour * HOUR_MS).toISOString().slice(0, 16);
    return cells.map((_, i) => ({ time, ...Object.fromEntries(NOW_VARIABLES.map((v, k) => [v, byVariable[k][i].values[0]])) }));
  },
  ['cams-now-v1'],
  { revalidate: 3 * 3600 }
);

/** Model values for this hour at each place, in the same order. Places in one grid cell share one read. */
export async function camsNow(places: { latitude: number; longitude: number }[]): Promise<CamsNow[]> {
  const cells = places.map((p) => gridCell(p.latitude, p.longitude));
  const unique = [...new Map(cells.map((c) => [`${c.y},${c.x}`, c])).values()].sort((a, b) => a.y - b.y || a.x - b.x);
  const values = await nowCells(unique, hourNow());
  return cells.map((c) => values[unique.findIndex((u) => u.y === c.y && u.x === c.x)]);
}
