import { describe, it, expect } from 'vitest';
import { compactResponse, expandResponse } from '../src/lib/aqi/compact';
import { getAQICategory } from '../src/lib/aqi/category';
import type { AQIApiResponse } from '../src/types/aqi';

const station = (id: string, aqi: number | null) => ({
  id,
  name: id,
  city: 'Delhi',
  state: 'Delhi',
  latitude: 28.6,
  longitude: 77.2,
  aqi,
  aqiStandard: 'IN_NAQI',
  category: getAQICategory(aqi),
  prominentPollutant: 'pm25',
  pollutants: {
    pm25: { id: 'pm25', name: 'Fine Particles', formula: 'PM2.5', value: 200, unit: 'µg/m³', subIndex: 333, isAvailable: true, min: 1, max: 2, avg: 1.5 },
    co: { id: 'co', name: 'Carbon Monoxide', formula: 'CO', value: 1.2, unit: 'mg/m³', subIndex: 60, isAvailable: true },
    no2: { id: 'no2', name: 'Something else', formula: 'NO₂', value: 40, unit: 'µg/m³', subIndex: 50, isAvailable: true },
  },
  lastUpdated: '2026-12-14T05:30:00Z',
  fetchedAt: '2026-12-14T05:40:00Z',
  isStale: false,
  source: 'CPCB',
  dataQualityStatus: 'active',
});

const sample = {
  success: true,
  timestamp: '2026-12-14T05:40:00Z',
  source: 'CPCB',
  cached: false,
  stations: [station('a', 331), station('b', null)],
  cities: [
    {
      city: 'Delhi',
      state: 'Delhi',
      stationCount: 2,
      activeStationCount: 1,
      avgAqi: 331,
      maxAqi: 331,
      minAqi: 331,
      dominantCategory: getAQICategory(331),
      worstStation: null,
      bestStation: null,
      lastUpdated: '2026-12-14T05:30:00Z',
    },
  ],
  attribution: { dataset: 'd', organization: 'o', license: 'l', licenseUrl: 'u', datasetUrl: 'u' },
} as unknown as AQIApiResponse;

describe('compact homepage data', () => {
  it('round-trips without changing anything', () => {
    const packed = JSON.parse(JSON.stringify(compactResponse(sample)));
    expect(expandResponse(packed)).toEqual(sample);
  });

  it('packs normal and unmeasured pollutants tightly and restores them exactly', () => {
    const reading = { value: 182, subIndex: 348, isAvailable: true, pollutantStatus: 'available', min: 62, max: 337, avg: 182 };
    const s = {
      ...station('c', 348),
      pollutants: {
        pm25: { id: 'pm25', name: 'Fine Particles', formula: 'PM2.5', unit: 'µg/m³', ...reading },
        pm10: { id: 'pm10', name: 'Coarse Particles', formula: 'PM10', unit: 'µg/m³', ...reading, avg: 180.5 },
        so2: { id: 'so2', name: 'Sulphur Dioxide', formula: 'SO₂', unit: 'µg/m³', value: null, subIndex: null, isAvailable: false, pollutantStatus: 'not_monitored' },
        o3: { id: 'o3', name: 'Ozone', formula: 'O₃', unit: 'µg/m³', value: null, subIndex: null, isAvailable: false, pollutantStatus: 'offline' },
      },
    };
    const full = { ...sample, stations: [s] } as unknown as AQIApiResponse;
    const packed = JSON.parse(JSON.stringify(compactResponse(full)));
    expect(packed.data.stations[0].pollutants.pm25).toEqual([182, 348, 62, 337]);
    expect(packed.data.stations[0].pollutants.pm10).toEqual([182, 348, 62, 337, 180.5]);
    expect(packed.data.stations[0].pollutants.so2).toBe(0);
    expect(expandResponse(packed)).toEqual(full);
  });

  it('is smaller', () => {
    expect(JSON.stringify(compactResponse(sample)).length).toBeLessThan(JSON.stringify(sample).length * 0.7);
  });

  it('keeps a non-standard category and pollutant text as they are', () => {
    const packed = compactResponse(sample);
    expect(typeof packed.data.stations[1].category).toBe('object'); // "Unavailable" is not in the table
    expect((packed.data.stations[0].pollutants as any).no2.name).toBe('Something else');
    expect((packed.data.stations[0].pollutants as any).pm25.name).toBeUndefined();
  });

  it('passes null through', () => {
    expect(expandResponse(null)).toBeNull();
  });
});
