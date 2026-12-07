import { describe, it, expect } from 'vitest';
import { CPCBProvider, filterCityRecords, cleanStationName } from '../src/lib/providers/cpcb';
import { summarizeStations } from '../src/lib/aqi/board';
import { CPCB_SAMPLE_RECORDS } from '../src/lib/fixtures/cpcb-sample';

const rec = (over: Record<string, unknown>) => ({
  id: 1, country: 'India', state: 'Maharashtra', city: 'Mumbai', station: 'Worli, Mumbai - MPCB',
  last_update: '10-11-2026 21:00:00', pollutant_id: 'PM2.5', pollutant_min: 10, pollutant_max: 90, pollutant_avg: 60,
  pollutant_unit: 'µg/m3', latitude: 19.0176, longitude: 72.818, ...over,
}) as any;

describe('cleanStationName', () => {
  it('drops the city and agency suffix', () => {
    expect(cleanStationName('Bandra Kurla Complex, Mumbai - MPCB')).toBe('Bandra Kurla Complex');
    expect(cleanStationName('Alandur Bus Depot, Chennai - CPCB')).toBe('Alandur Bus Depot');
    expect(cleanStationName('Talkatora District Industries Center, Lucknow - CPCB')).toBe('Talkatora District Industries Center');
  });
  it('keeps names that have no suffix', () => {
    expect(cleanStationName('Silk Board')).toBe('Silk Board');
  });
});

describe('filterCityRecords', () => {
  it('keeps only the wanted cities with valid coordinates', () => {
    const rows = [
      rec({}),
      rec({ city: 'Delhi', station: 'ITO, Delhi - CPCB' }),
      rec({ city: 'MUMBAI ', station: 'No coords', latitude: undefined, longitude: undefined }),
      rec({ city: 'Bangalore', station: 'Silk Board, Bengaluru - KSPCB' }),
    ];
    const out = filterCityRecords(rows, ['mumbai', 'bengaluru', 'bangalore']);
    expect(out.map((r) => r.station)).toEqual(['Worli, Mumbai - MPCB', 'Silk Board, Bengaluru - KSPCB']);
  });
});

describe('normalizing other cities', () => {
  const provider = new CPCBProvider('test');

  it('never maps another city station onto an NCR registry station', () => {
    // A name containing "ito" or "loni" would match NCR stations through the registry's loose name match
    const rows = [
      rec({ station: 'Victoria, Kolkata - WBPCB', city: 'Kolkata', latitude: 22.5448, longitude: 88.3426 }),
      rec({ station: 'Colonial Loni Road, Lucknow - CPCB', city: 'Lucknow', latitude: 26.85, longitude: 80.95 }),
    ];
    const out = provider.normalizeRecords(filterCityRecords(rows, ['kolkata', 'lucknow']), { matchRegistry: false });
    expect(out.map((s) => s.name)).toEqual(['Victoria', 'Colonial Loni Road']);
    expect(out.every((s) => s.id.startsWith('station-'))).toBe(true);
    expect(out.map((s) => s.city)).toEqual(['Kolkata', 'Lucknow']);
    expect(out[0].agency).toBe('WBPCB');
  });

  it('builds a real AQI from the sample feed rows for Mumbai', () => {
    const rows = filterCityRecords(CPCB_SAMPLE_RECORDS, ['mumbai']);
    const out = provider.normalizeRecords(rows, { matchRegistry: false });
    expect(out.length).toBeGreaterThan(0);
    expect(out.every((s) => s.city === 'Mumbai' && s.latitude > 18 && s.latitude < 20)).toBe(true);
    expect(out.some((s) => s.aqi !== null)).toBe(true);
  });
});

describe('summarizeStations', () => {
  const provider = new CPCBProvider('test');
  const istNow = () => {
    const d = new Date(Date.now() + 5.5 * 3600 * 1000);
    const p = (n: number) => String(n).padStart(2, '0');
    return `${p(d.getUTCDate())}-${p(d.getUTCMonth() + 1)}-${d.getUTCFullYear()} ${p(d.getUTCHours())}:${p(d.getUTCMinutes())}:00`;
  };
  const mk = (station: string, pm25: number, lat: number, last: string) =>
    rec({ station, pollutant_avg: pm25, latitude: lat, longitude: 72.8, last_update: last });

  it('averages fresh measured stations and names the highest and lowest', () => {
    const rows = [
      mk('A, Mumbai - MPCB', 30, 19.1, istNow()),
      mk('B, Mumbai - MPCB', 120, 19.2, istNow()),
    ];
    const stations = provider.normalizeRecords(rows, { matchRegistry: false });
    const aqis = stations.map((x) => x.aqi as number);
    expect(aqis.every((v) => v > 0)).toBe(true);
    const s = summarizeStations(stations);
    expect(s.activeStationCount).toBe(2);
    expect(s.avgAqi).toBe(Math.round((aqis[0] + aqis[1]) / 2));
    expect(s.maxStation).toEqual({ name: 'B', aqi: Math.max(...aqis) });
    expect(s.minStation).toEqual({ name: 'A', aqi: Math.min(...aqis) });
  });

  it('does not invent an average from old readings', () => {
    const stations = provider.normalizeRecords(
      [mk('A, Mumbai - MPCB', 30, 19.1, '01-01-2020 10:00:00')],
      { matchRegistry: false }
    );
    const s = summarizeStations(stations);
    expect(s.stationCount).toBe(1);
    expect(s.activeStationCount).toBe(0);
    expect(s.avgAqi).toBeNull();
  });
});
