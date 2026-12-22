import { describe, expect, it } from 'vitest';
import { OTHER_CITY_BY_KEY } from '../src/lib/fixtures/other-cities';
import { CITY_CENTERS } from '../src/lib/places';
import { cigarettesFor, defaultRival, longDate, versusLine, yearFor, YEAR_CITIES, YEAR_META } from '../src/lib/year-in-air';

describe('Year in Air data', () => {
  it('only has cities with a live page, once each, most polluted first', () => {
    expect(new Set(YEAR_CITIES.map((c) => c.key)).size).toBe(YEAR_CITIES.length);
    for (const c of YEAR_CITIES) expect(c.key in OTHER_CITY_BY_KEY || c.key in CITY_CENTERS, c.key).toBe(true);
    expect(YEAR_CITIES.map((c) => c.avg)).toEqual([...YEAR_CITIES.map((c) => c.avg)].sort((a, b) => b - a));
  });

  it('is consistent within each city', () => {
    for (const c of YEAR_CITIES) {
      expect(c.months).toHaveLength(12);
      expect(c.days).toBeGreaterThanOrEqual(220);
      expect(c.days).toBeLessThanOrEqual(YEAR_META.totalDays);
      expect(c.over).toBeLessThanOrEqual(c.days);
      expect(c.worst[1]).toBeGreaterThan(c.best[1]);
      expect(c.worst[0] >= YEAR_META.start && c.worst[0] <= YEAR_META.end).toBe(true);
    }
  });

  it('has the big cities', () => {
    for (const k of ['delhi', 'mumbai', 'bengaluru', 'kolkata', 'chennai', 'hyderabad', 'pune', 'ahmedabad', 'jaipur', 'lucknow']) {
      expect(yearFor(k), k).toBeDefined();
    }
  });

  it('turns PM2.5 into cigarettes, rounded to 10', () => {
    expect(cigarettesFor(22, 365)).toBe(370);
    expect(cigarettesFor(44, 352)).toBe(700);
  });

  it('compares two cities whichever way round they are given', () => {
    const delhi = yearFor('delhi')!;
    const mumbai = yearFor('mumbai')!;
    expect(versusLine(delhi, mumbai)).toBe(versusLine(mumbai, delhi));
    expect(versusLine(delhi, mumbai)).toMatch(/^Delhi's air was/);
    expect(versusLine(delhi, delhi)).toContain('about the same');
    expect(defaultRival('delhi').key).toBe('mumbai');
    expect(longDate('2026-11-09')).toBe('9 November');
  });
});
