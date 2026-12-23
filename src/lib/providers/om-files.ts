/**
 * Weather and air quality models as files on AWS Open Data, published by Open-Meteo (CC BY 4.0).
 * Open-Meteo's own API is free for non-commercial use only and this site shows ads, so the files are read directly.
 *
 * Each file holds one variable for the whole world over a fixed number of hours, past and forecast, with the newest
 * value known for each hour. One place needs a few small range requests.
 */
const BUCKET = 'https://openmeteo.s3.amazonaws.com/data';
/** Places read from one file at the same time */
const READS_AT_ONCE = 8;

export interface OmModel {
  folder: string;
  /** Hours in one file */
  chunkHours: number;
}

export interface GridCell {
  y: number;
  x: number;
}

/** Hourly values, one per hour from `start` (hours since 1970, UTC). null where the model has none. */
export interface HourlySeries {
  start: number;
  values: (number | null)[];
}

/** Files that together cover the hours `from` to `to` (hours since 1970, UTC) */
export function chunksFor(from: number, to: number, chunkHours: number): number[] {
  const first = Math.floor(from / chunkHours);
  const last = Math.floor(to / chunkHours);
  return Array.from({ length: last - first + 1 }, (_, i) => first + i);
}

class RangeFile {
  constructor(private readonly url: string, private readonly signal: AbortSignal) {}

  async count(): Promise<number> {
    const r = await fetch(this.url, { method: 'HEAD', cache: 'no-store', signal: this.signal });
    if (!r.ok) throw new Error(`Model file HTTP ${r.status}`);
    return Number(r.headers.get('content-length'));
  }

  async getBytes(offset: number, size: number): Promise<Uint8Array> {
    const r = await fetch(this.url, { headers: { Range: `bytes=${offset}-${offset + size - 1}` }, cache: 'no-store', signal: this.signal });
    if (r.status !== 206) throw new Error(`Model file HTTP ${r.status}`);
    return new Uint8Array(await r.arrayBuffer());
  }

  async close(): Promise<void> {}
}

/** One file's hours for several cells, as [cell][hour]. */
async function readChunk(model: OmModel, variable: string, chunk: number, cells: GridCell[], signal: AbortSignal): Promise<Float32Array[]> {
  const { OmFileReader, OmDataType } = await import('@openmeteo/file-reader');
  const reader = await OmFileReader.create(new RangeFile(`${BUCKET}/${model.folder}/${variable}/chunk_${chunk}.om`, signal));
  try {
    const out: Float32Array[] = [];
    let next = 0;
    const worker = async () => {
      while (next < cells.length) {
        const i = next++;
        const { y, x } = cells[i];
        out[i] = await reader.read({
          type: OmDataType.FloatArray,
          ranges: [{ start: y, end: y + 1 }, { start: x, end: x + 1 }, { start: 0, end: model.chunkHours }],
        });
      }
    };
    await Promise.all(Array.from({ length: Math.min(READS_AT_ONCE, cells.length) }, worker));
    return out;
  } finally {
    reader.dispose();
  }
}

/** Hourly values for each cell from `from` to `to`. A file that is not published yet leaves its hours empty. */
export async function readHours(
  model: OmModel,
  variable: string,
  cells: GridCell[],
  from: number,
  to: number,
  timeoutMs = 10_000
): Promise<HourlySeries[]> {
  const signal = AbortSignal.timeout(timeoutMs);
  const chunks = chunksFor(from, to, model.chunkHours);
  const parts = await Promise.all(chunks.map((c) => readChunk(model, variable, c, cells, signal).catch(() => null)));
  if (parts.every((p) => p === null)) throw new Error('MODEL_UNAVAILABLE');
  return cells.map((_, i) => ({
    start: from,
    values: Array.from({ length: to - from + 1 }, (_, h) => {
      const hour = from + h;
      const v = parts[Math.floor(hour / model.chunkHours) - chunks[0]]?.[i][hour % model.chunkHours];
      return v !== undefined && Number.isFinite(v) ? Math.round(v * 10) / 10 : null;
    }),
  }));
}
