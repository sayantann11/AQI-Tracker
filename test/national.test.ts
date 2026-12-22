import { describe, it, expect } from 'vitest';
import { CPCBProvider, filterLocatedRecords, getFreshnessStatus, parseCPCBDate } from '../src/lib/providers/cpcb';
import { AQIDataManager } from '../src/lib/providers/manager';
import { isActive } from '../src/lib/aqi/board';

const istNow = () => {
  const d = new Date(Date.now() + 5.5 * 3600 * 1000);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${p(d.getUTCDate())}-${p(d.getUTCMonth() + 1)}-${d.getUTCFullYear()} ${p(d.getUTCHours())}:${p(d.getUTCMinutes())}:00`;
};
const rows = (station: string, city: string, lat: number, lng: number, sub: number, last = istNow()) =>
  ['PM2.5', 'PM10', 'NO2'].map((pollutant_id) => ({
    country: 'India', state: 'X', city, station, last_update: last, pollutant_id,
    min_value: sub, max_value: sub, avg_value: sub, latitude: lat, longitude: lng,
  })) as any[];

const provider = new CPCBProvider('test');
const build = (r: any[]) => provider.normalizeRecords(filterLocatedRecords(r), { matchRegistry: false });

describe('reading times', () => {
  it('never treats an unreadable time as live', () => {
    for (const bad of ['', 'NA', 'yesterday', undefined as any]) {
      expect(getFreshnessStatus(parseCPCBDate(bad))).toBe('stale');
    }
    expect(build(rows('A, Pune - MPCB', 'Pune', 18.5, 73.8, 90, 'NA')).filter(isActive)).toEqual([]);
  });
  it('rejects times well in the future but allows a slightly fast clock', () => {
    const now = new Date('2026-12-22T10:00:00Z');
    expect(getFreshnessStatus(new Date('2026-12-22T10:20:00Z'), now)).toBe('fresh');
    expect(getFreshnessStatus(new Date('2026-12-23T10:00:00Z'), now)).toBe('unavailable');
    expect(isActive({ aqi: 90, freshnessStatus: 'unavailable' } as any)).toBe(false);
  });
});

describe('national feed', () => {
  it('drops rows without a usable place', () => {
    const r = [...rows('A, Pune - MPCB', 'Pune', 18.5, 73.8, 90), ...rows('B', 'Pune', 0, 0, 90), ...rows('C', '', 18.5, 73.8, 90)];
    expect(build(r).map((s) => s.name)).toEqual(['A']);
  });
  it('gives a place outside Delhi NCR its real nearby station, not a model estimate', async () => {
    const stations = build(rows('Shivajinagar, Pune - IITM', 'Pune', 18.53, 73.85, 140));
    const hit = await new AQIDataManager().getAQIForLocation(18.52, 73.856, 'Pune', 'Pune', stations);
    expect(hit).toMatchObject({ isEstimate: false, method: 'station', primary: { name: 'Shivajinagar', aqi: 140 } });
  });
});
