/** One line of the "AQI by area" table on a Delhi NCR city page. */
export interface CityAreaRow {
  key: string;
  label: string;
  href: string;
  /** True for an official monitor, false for an area estimated from the monitors around it */
  measured: boolean;
  aqi: number | null;
  category: string | null;
  /** Colour of the AQI category, for the number */
  color: string | null;
  /** Only monitors have a PM2.5 reading */
  pm25: number | null;
  /** Reading time (ISO), monitors only */
  updated: string | null;
}

/** Highest AQI first. Places without a reading come last, in name order. */
export function sortAreaRows(rows: CityAreaRow[]): CityAreaRow[] {
  return [...rows].sort(
    (a, b) => (b.aqi ?? -1) - (a.aqi ?? -1) || a.label.localeCompare(b.label, 'en', { numeric: true })
  );
}

export interface CityAreaExtremes {
  worst: CityAreaRow;
  best: CityAreaRow;
  /** Number of monitors with a reading */
  count: number;
}

/** Highest and lowest reading among official monitors; estimates never count. Null below two readings. */
export function areaExtremes(rows: CityAreaRow[]): CityAreaExtremes | null {
  const live = sortAreaRows(rows.filter((r) => r.measured && r.aqi !== null));
  if (live.length < 2) return null;
  return { worst: live[0], best: live[live.length - 1], count: live.length };
}

/** Newest reading time in the table (ISO), or null. */
export function newestAreaReading(rows: CityAreaRow[]): string | null {
  let best: number | null = null;
  for (const r of rows) {
    const t = r.updated ? Date.parse(r.updated) : NaN;
    if (Number.isFinite(t) && (best === null || t > best)) best = t;
  }
  return best === null ? null : new Date(best).toISOString();
}
