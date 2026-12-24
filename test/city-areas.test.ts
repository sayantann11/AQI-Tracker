import { describe, it, expect } from 'vitest';
import { areaExtremes, newestAreaReading, sortAreaRows, type CityAreaRow } from '../src/lib/aqi/city-areas';

const row = (label: string, aqi: number | null, extra: Partial<CityAreaRow> = {}): CityAreaRow => ({
  key: label,
  label,
  href: `/delhi/${label}`,
  measured: true,
  aqi,
  category: aqi === null ? null : 'Poor',
  color: null,
  pm25: null,
  updated: null,
  ...extra,
});

describe('sortAreaRows', () => {
  it('puts the highest AQI first and places without a reading last, by name', () => {
    const rows = [row('Sector 62', null), row('b', 210), row('Sector 9', null), row('a', 340)];
    expect(sortAreaRows(rows).map((r) => r.label)).toEqual(['a', 'b', 'Sector 9', 'Sector 62']);
    expect(rows[0].label).toBe('Sector 62');
  });
});

describe('areaExtremes', () => {
  it('compares official monitors only, never estimates', () => {
    const e = areaExtremes([row('est-high', 480, { measured: false }), row('a', 340), row('b', 210), row('est-low', 40, { measured: false })]);
    expect(e?.worst.label).toBe('a');
    expect(e?.best.label).toBe('b');
    expect(e?.count).toBe(2);
  });

  it('says nothing with fewer than two readings', () => {
    expect(areaExtremes([row('a', 340), row('b', null)])).toBeNull();
    expect(areaExtremes([])).toBeNull();
  });
});

describe('newestAreaReading', () => {
  it('returns the newest time and skips missing or broken ones', () => {
    expect(
      newestAreaReading([
        row('a', 1, { updated: '2026-12-24T05:30:00.000Z' }),
        row('b', 1, { updated: '2026-12-24T06:30:00.000Z' }),
        row('c', 1, { updated: 'soon' }),
        row('d', 1),
      ])
    ).toBe('2026-12-24T06:30:00.000Z');
    expect(newestAreaReading([row('a', 1)])).toBeNull();
  });
});
