import { unstable_cache } from 'next/cache';

/**
 * Copernicus CAMS global air quality model, read from Open-Meteo's public files on AWS Open Data (CC BY 4.0).
 * Open-Meteo's own API is free for non-commercial use only and this site shows ads, so the files are read directly.
 *
 * Each file holds 217 hours for the whole world on a 0.4° grid; one place needs a few small range requests.
 */
const BUCKET = 'https://openmeteo.s3.amazonaws.com/data/cams_global';
export const CHUNK_HOURS = 217;
const STEP = 0.4;
const HOUR_MS = 3600_000;

export type CamsVariable = 'pm2_5' | 'pm10' | 'carbon_monoxide' | 'nitrogen_dioxide' | 'sulphur_dioxide' | 'ozone';

export interface GridCell {
  y: number;
  x: number;
}

export const gridCell = (lat: number, lng: number): GridCell => ({
  y: Math.round((lat + 90) / STEP),
  x: Math.round((lng + 180) / STEP) % 900,
});

/** Files that together cover the hours `from` to `to` (hours since 1970, UTC) */
export function chunksFor(from: number, to: number): number[] {
  const first = Math.floor(from / CHUNK_HOURS);
  const last = Math.floor(to / CHUNK_HOURS);
  return Array.from({ length: last - first + 1 }, (_, i) => first + i);
}

/** Hourly values, one per hour from `start` (hours since 1970, UTC). null where the model has none. */
export interface CamsSeries {
  start: number;
  values: (number | null)[];
}

class RangeFile {
  constructor(private readonly url: string, private readonly signal: AbortSignal) {}

  async count(): Promise<number> {
    const r = await fetch(this.url, { method: 'HEAD', cache: 'no-store', signal: this.signal });
    if (!r.ok) throw new Error(`CAMS file HTTP ${r.status}`);
    return Number(r.headers.get('content-length'));
  }

  async getBytes(offset: number, size: number): Promise<Uint8Array> {
    const r = await fetch(this.url, { headers: { Range: `bytes=${offset}-${offset + size - 1}` }, cache: 'no-store', signal: this.signal });
    if (r.status !== 206) throw new Error(`CAMS file HTTP ${r.status}`);
    return new Uint8Array(await r.arrayBuffer());
  }

  async close(): Promise<void> {}
}

/** One file's hours for several cells, as [cell][hour]. */
async function readChunk(variable: CamsVariable, chunk: number, cells: GridCell[], signal: AbortSignal): Promise<Float32Array[]> {
  const { OmFileReader, OmDataType } = await import('@openmeteo/file-reader');
  const reader = await OmFileReader.create(new RangeFile(`${BUCKET}/${variable}/chunk_${chunk}.om`, signal));
  try {
    const out: Float32Array[] = [];
    for (const { y, x } of cells) {
      out.push(
        await reader.read({
          type: OmDataType.FloatArray,
          ranges: [{ start: y, end: y + 1 }, { start: x, end: x + 1 }, { start: 0, end: CHUNK_HOURS }],
        })
      );
    }
    return out;
  } finally {
    reader.dispose();
  }
}

/** Hourly values for each cell from `from` to `to`. A file that is not published yet leaves its hours empty. */
export async function readCams(variable: CamsVariable, cells: GridCell[], from: number, to: number, timeoutMs = 10_000): Promise<CamsSeries[]> {
  const signal = AbortSignal.timeout(timeoutMs);
  const chunks = chunksFor(from, to);
  const parts = await Promise.all(chunks.map((c) => readChunk(variable, c, cells, signal).catch(() => null)));
  if (parts.every((p) => p === null)) throw new Error('CAMS_UNAVAILABLE');
  return cells.map((_, i) => ({
    start: from,
    values: Array.from({ length: to - from + 1 }, (_, h) => {
      const hour = from + h;
      const v = parts[Math.floor(hour / CHUNK_HOURS) - chunks[0]]?.[i][hour % CHUNK_HOURS];
      return v !== undefined && Number.isFinite(v) && v >= 0 ? Math.round(v * 10) / 10 : null;
    }),
  }));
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
