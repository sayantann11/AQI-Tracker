import { readHours, type GridCell, type HourlySeries, type OmModel } from './om-files';

/** ECMWF IFS weather model: 9 km grid, hourly, 15 days ahead, updated every 6 hours. */
const IFS: OmModel = { folder: 'ecmwf_ifs', chunkHours: 504 };

export type WeatherVariable =
  | 'boundary_layer_height'
  | 'wind_u_component_10m'
  | 'wind_v_component_10m'
  | 'precipitation'
  | 'temperature_2m';

/** The model's O1280 grid: rows of latitude counted from the North Pole, each with 4 points more than the last. */
const HALF_ROWS = 1280;
const ROW_STEP = 180 / (2 * HALF_ROWS + 0.5);

/** The model's point nearest to a place. The file lists all points in one long row. Northern Hemisphere only. */
export function ifsCell(lat: number, lng: number): GridCell {
  const row = Math.round(HALF_ROWS - 0.5 - lat / ROW_STEP);
  const points = 20 + 4 * row;
  const before = 2 * row * row + 18 * row;
  const x = Math.round((((lng % 360) + 360) % 360) / (360 / points)) % points;
  return { y: 0, x: before + x };
}

/** Hourly weather at each grid point from `from` to `to` (hours since 1970, UTC). */
export function readWeather(variable: WeatherVariable, cells: GridCell[], from: number, to: number, timeoutMs?: number): Promise<HourlySeries[]> {
  return readHours(IFS, variable, cells, from, to, timeoutMs);
}
