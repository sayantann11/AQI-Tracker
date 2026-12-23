import { describe, it, expect } from 'vitest';
import { indiaAqiFromPm25, pm25FromAqi, usAqiFromPm25 } from '../src/lib/aqi/scales';

describe('AQI scales', () => {
  it('matches the EPA 2024 breakpoints', () => {
    expect([9, 35.4, 55.4, 125.4, 225.4, 325.4].map(usAqiFromPm25)).toEqual([50, 100, 150, 200, 300, 500]);
    expect(usAqiFromPm25(400)).toBeGreaterThan(500);
  });
  it('goes from AQI to PM2.5 and back', () => {
    for (const a of [30, 120, 180, 260, 420, 600]) expect(Math.abs(usAqiFromPm25(pm25FromAqi(a, 'us')) - a)).toBeLessThanOrEqual(1);
    expect(pm25FromAqi(200, 'in')).toBe(90);
    expect(pm25FromAqi(300, 'in')).toBe(120);
    expect(indiaAqiFromPm25(90)).toBe(200);
  });
});
