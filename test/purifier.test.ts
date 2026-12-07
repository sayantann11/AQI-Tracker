import { describe, it, expect } from 'vitest';
import { sizePurifier, suggestedAch, indoorPm25, M3H_PER_CFM } from '../src/lib/aqi/purifier';

describe('sizePurifier', () => {
  it('matches the AHAM 2/3 rule at about 5 ACH for an 8 ft ceiling', () => {
    // 12 x 12 ft room, 144 sq ft -> 2/3 rule says ~96 CFM
    const r = sizePurifier({ length: 12, width: 12, height: 8, unit: 'ft', outdoorPm25: 150, targetAch: 5 })!;
    expect(r.areaSqFt).toBeCloseTo(144, 5);
    expect(r.cadrCfm).toBeGreaterThan(90);
    expect(r.cadrCfm).toBeLessThan(100);
  });

  it('computes metric rooms', () => {
    const r = sizePurifier({ length: 4, width: 3, height: 3, unit: 'm', outdoorPm25: 100, targetAch: 5 })!;
    expect(r.volumeM3).toBeCloseTo(36, 5);
    expect(r.cadrM3h).toBeCloseTo(180, 5);
    expect(r.cadrCfm).toBeCloseTo(180 / M3H_PER_CFM, 5);
    expect(r.minutesFor5Changes).toBeCloseTo(60, 5);
  });

  it('rejects empty or negative sizes', () => {
    expect(sizePurifier({ length: 0, width: 3, height: 3, unit: 'm', outdoorPm25: 100, targetAch: 5 })).toBeNull();
    expect(sizePurifier({ length: 3, width: -1, height: 3, unit: 'm', outdoorPm25: 100, targetAch: 5 })).toBeNull();
  });
});

describe('indoor estimate', () => {
  it('drops sharply with a purifier', () => {
    const without = indoorPm25(300, 0, 0.7);
    const withP = indoorPm25(300, 5, 0.7);
    expect(without).toBeGreaterThan(150);
    expect(withP).toBeLessThan(40);
  });
});

describe('suggestedAch', () => {
  it('asks for more air changes as AQI worsens', () => {
    expect(suggestedAch(80)).toBe(3);
    expect(suggestedAch(180)).toBe(4);
    expect(suggestedAch(250)).toBe(5);
    expect(suggestedAch(420)).toBe(6);
    expect(suggestedAch(null)).toBe(5);
  });
});
