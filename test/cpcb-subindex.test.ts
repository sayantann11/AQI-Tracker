import { describe, it, expect } from 'vitest';
import { calculateSubIndex, concentrationFromSubIndex, aggregateSubIndices } from '../src/lib/aqi/calculator';
import { CPCBProvider } from '../src/lib/providers/cpcb';
import type { CPCBRecordFixture } from '../src/lib/fixtures/cpcb-sample';
import type { PollutantId } from '../src/types/aqi';

/**
 * The CPCB data.gov.in feed publishes per-pollutant sub-indices, not concentrations. Rows below are
 * NIH Narela as the feed sent them on Dec 15, 2026 (about 8 AM IST). Read as concentrations they gave
 * AQI 371 led by "29 mg/m³" of CO; read as sub-indices the AQI is 111, led by PM2.5.
 */
const narela: Array<[string, number]> = [
  ['PM2.5', 111], ['PM10', 91], ['NO2', 32], ['SO2', 6], ['CO', 29], ['OZONE', 15], ['NH3', 13],
];
const row = (pollutant_id: string, avg: number): CPCBRecordFixture => ({
  id: 1, country: 'India', state: 'Delhi', city: 'Delhi', station: 'NIH Narela, Delhi - DPCC',
  last_update: '15-12-2026 08:00:00', pollutant_id,
  pollutant_min: avg, pollutant_max: avg, pollutant_avg: avg, pollutant_unit: 'NA',
});

describe('CPCB feed sub-indices', () => {
  it('uses the feed values as the AQI sub-indices', () => {
    const [s] = new CPCBProvider('test').normalizeRecords(narela.map(([p, v]) => row(p, v)));
    expect(s.aqi).toBe(111);
    expect(s.prominentPollutant).toBe('pm25');
    expect(s.pollutants.pm25.subIndex).toBe(111);
    expect(s.pollutants.co.subIndex).toBe(29);
    // concentrations are derived from the sub-indices
    expect(s.pollutants.pm25.value).toBe(64); // 111 is in the 101-200 band: 61-90 µg/m³
    expect(s.pollutants.co.value).toBe(0.6); // mg/m³
  });

  it('keeps feed values above 30 for CO, which are ordinary sub-indices', () => {
    const [s] = new CPCBProvider('test').normalizeRecords([row('PM2.5', 90), row('PM10', 80), row('CO', 120)]);
    expect(s.aqi).toBe(120);
    expect(s.prominentPollutant).toBe('co');
  });

  it('drops values outside the 0-500 index scale', () => {
    const [s] = new CPCBProvider('test').normalizeRecords([row('PM2.5', 90), row('PM10', 80), row('CO', 999)]);
    expect(s.pollutants.co.value).toBeNull();
    expect(s.aqi).toBe(90);
  });

  it('round-trips concentration and sub-index for every pollutant', () => {
    const ids: PollutantId[] = ['pm25', 'pm10', 'no2', 'so2', 'o3', 'nh3'];
    for (const id of ids) {
      for (const i of [0, 25, 50, 51, 99, 150, 250, 350, 450, 500]) {
        const c = concentrationFromSubIndex(id, i)!;
        expect(Math.abs((calculateSubIndex(id, c) as number) - i)).toBeLessThanOrEqual(3);
      }
    }
  });

  it('applies the particulate rule to sub-indices', () => {
    expect(aggregateSubIndices({ o3: 11 }).aqi).toBeNull();
    expect(aggregateSubIndices({ pm25: 272, pm10: 151, no2: 28 }).aqi).toBe(272);
  });
});
