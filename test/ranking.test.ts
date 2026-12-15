import { describe, it, expect } from 'vitest';
import { rankStations, cityAverages, newestReading, displayStationName } from '../src/lib/aqi/ranking';
import type { StationMeasurement } from '../src/types/aqi';

const st = (id: string, city: string, aqi: number | null, pm25: number | null, extra: Partial<StationMeasurement> = {}) =>
  ({
    id,
    name: id,
    city,
    aqi,
    category: { label: 'Very Poor' },
    pollutants: { pm25: pm25 === null ? { isAvailable: false, value: null } : { isAvailable: true, value: pm25 } },
    lastUpdated: '2026-12-15T04:30:00.000Z',
    freshnessStatus: 'fresh',
    ...extra,
  }) as unknown as StationMeasurement;

describe('rankStations', () => {
  it('ranks by measured PM2.5, worst first', () => {
    const r = rankStations([st('a', 'Delhi', 300, 150), st('b', 'Delhi', 410, 290), st('c', 'Noida', 250, 100)]);
    expect(r.map((x) => x.id)).toEqual(['b', 'a', 'c']);
    expect(r[0].cigarettes).toBeCloseTo(13.2, 1);
  });

  it('leaves out estimates, stale stations and stations without PM2.5', () => {
    const r = rankStations([
      st('est', 'Noida', 312, 108, { isEstimate: true }),
      st('stale', 'Delhi', 400, 260, { freshnessStatus: 'stale' }),
      st('gas', 'Delhi', 286, null),
      st('ok', 'Delhi', 235, 101),
    ]);
    expect(r.map((x) => x.id)).toEqual(['ok']);
  });

  it('a high gas-driven AQI does not outrank higher PM2.5', () => {
    const r = rankStations([st('co', 'Faridabad', 353, 67), st('pm', 'Delhi', 330, 200)]);
    expect(r[0].id).toBe('pm');
  });

  it('leaves out stations outside the ranked NCR cities', () => {
    const r = rankStations([st('m', 'Meerut', 90, 35), st('b', 'Ballabgarh', 146, 28), st('g', 'Ghaziabad', 56, 22)]);
    expect(r.map((x) => x.id)).toEqual(['g']);
  });

  it('shows short station names', () => {
    const r = rankStations([st('n62', 'Noida', 200, 80, { name: 'Sector-62, Noida' })]);
    expect(r[0].name).toBe('Sector-62');
  });
});

describe('displayStationName', () => {
  it('drops the agency and a repeated city', () => {
    expect(displayStationName('Nathu Colony, Ballabgarh - HSPCB', 'Ballabgarh')).toBe('Nathu Colony');
    expect(displayStationName('Sector-4C Shatabdi Nagar, Meerut-UPPCB', 'Meerut')).toBe('Sector-4C Shatabdi Nagar');
    expect(displayStationName('Sector-51, Gurugram', 'Gurugram')).toBe('Sector-51');
    expect(displayStationName('IHBAS, Dilshad Garden', 'Delhi')).toBe('IHBAS, Dilshad Garden');
    expect(displayStationName('Nehru Nagar', 'Delhi')).toBe('Nehru Nagar');
  });
});

describe('cityAverages', () => {
  it('averages PM2.5 per city and sorts worst first', () => {
    const ranked = rankStations([
      st('d1', 'Delhi', 400, 200),
      st('d2', 'Delhi', 300, 100),
      st('g1', 'Gurugram', 390, 220),
      st('m1', 'Meerut', 200, 90),
    ]);
    const c = cityAverages(ranked);
    expect(c.map((x) => [x.city, x.avgPm25, x.stations])).toEqual([
      ['Gurugram', 220, 1],
      ['Delhi', 150, 2],
    ]);
  });
});

describe('newestReading', () => {
  it('returns the newest timestamp or null', () => {
    expect(newestReading([])).toBeNull();
    const r = rankStations([st('a', 'Delhi', 300, 150, { lastUpdated: '2026-12-15T03:30:00.000Z' }), st('b', 'Delhi', 300, 160)]);
    expect(newestReading(r)).toBe('2026-12-15T04:30:00.000Z');
  });
});
