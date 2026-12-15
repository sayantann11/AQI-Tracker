import { describe, it, expect } from 'vitest';
import { calculateNationalAQI } from '../src/lib/aqi/calculator';
import { CPCBProvider } from '../src/lib/providers/cpcb';
import { summarizeStations } from '../src/lib/aqi/board';
import type { CPCBRecordFixture } from '../src/lib/fixtures/cpcb-sample';

/**
 * A station that reports only gases (Sector-143 Noida on Dec 15, 2026 sent a lone ozone reading of 11)
 * must not get a low "Good" AQI, and must stay out of averages and the cleanest-station pick.
 */
const row = (station: string, pollutant_id: string, avg: number, lat: number, lng: number): CPCBRecordFixture => ({
  id: 1,
  country: 'India',
  state: 'Uttar_Pradesh',
  city: 'Noida',
  station,
  last_update: '15-12-2026 08:00:00',
  pollutant_id,
  pollutant_min: avg,
  pollutant_max: avg,
  pollutant_avg: avg,
  pollutant_unit: 'NA',
  latitude: lat,
  longitude: lng,
});

describe('stations without particulate readings', () => {
  it('gives no AQI from gases alone', () => {
    const r = calculateNationalAQI({ o3: 11 });
    expect(r.aqi).toBeNull();
    expect(r.prominentPollutant).toBeNull();
    expect(r.isSufficient).toBe(false);
    expect(r.activeCount).toBe(1);
  });

  it('keeps a provisional AQI when a particulate is present', () => {
    const r = calculateNationalAQI({ pm10: 153, o3: 21 });
    expect(r.aqi).not.toBeNull();
    expect(r.prominentPollutant).toBe('pm10');
  });

  it('leaves an ozone-only station out of the average and the cleanest pick', () => {
    const provider = new CPCBProvider('test');
    const now = new Date();
    const stations = provider
      .normalizeRecords([
        row('Sector-143, Noida - UPPCB', 'OZONE', 11, 28.5004, 77.3864),
        // feed values are sub-indices
        row('Sector-62, Noida - IMD', 'PM2.5', 320, 28.6245, 77.357),
        row('Sector-62, Noida - IMD', 'PM10', 200, 28.6245, 77.357),
        row('Sector-62, Noida - IMD', 'NO2', 40, 28.6245, 77.357),
      ])
      // freshness is computed against the real clock; pin both to now so the test does not age out
      .map((s) => ({ ...s, lastUpdated: now.toISOString(), freshnessStatus: 'fresh' as const }));

    const ozoneOnly = stations.find((s) => s.pollutants.o3.value === 11 && s.pollutants.pm25.value === null)!;
    expect(ozoneOnly.aqi).toBeNull();
    expect(ozoneOnly.prominentPollutant).toBeNull();
    expect(ozoneOnly.dataQualityStatus).not.toBe('active');

    const summary = summarizeStations(stations);
    expect(summary.activeStationCount).toBe(1);
    expect(summary.minStation?.aqi).toBe(320);
    expect(summary.avgAqi).toBe(summary.minStation?.aqi);
  });
});
