import { describe, it, expect } from 'vitest';
import { calculateSubIndex } from '../src/lib/aqi/calculator';

/** Sub-indices follow the CPCB NAQI breakpoints, interpolated linearly inside each band. */
describe('CPCB NAQI sub-index', () => {
  it('matches band edges', () => {
    expect(calculateSubIndex('pm25', 30)).toBe(50);
    expect(calculateSubIndex('pm25', 60)).toBe(100);
    expect(calculateSubIndex('pm25', 90)).toBe(200);
    expect(calculateSubIndex('pm25', 120)).toBe(300);
    expect(calculateSubIndex('pm25', 250)).toBe(400);
  });
  it('gives the severe-band values seen in Delhi smog', () => {
    expect(calculateSubIndex('pm25', 335)).toBe(434);
    expect(calculateSubIndex('pm25', 268)).toBe(408);
    expect(calculateSubIndex('pm10', 355)).toBe(306);
  });
});
