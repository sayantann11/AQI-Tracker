import { describe, expect, it } from 'vitest';
import { DELHI_NCR_STATIONS } from '../src/lib/fixtures/delhi-stations';
import {
  cleanestHours, dirtiestHour, STATION_YEAR_META, STATION_YEARS, stationYear, winterHoursSentence, yearSentences,
} from '../src/lib/station-year';

describe('station history', () => {
  it('only covers stations the site knows, once each', () => {
    const known = new Set(DELHI_NCR_STATIONS.map((s) => s.id));
    expect(new Set(STATION_YEARS.map((s) => s.id)).size).toBe(STATION_YEARS.length);
    for (const s of STATION_YEARS) expect(known.has(s.id), s.id).toBe(true);
  });

  it('is consistent within each station', () => {
    for (const s of STATION_YEARS) {
      expect(s.months).toHaveLength(12);
      expect(s.winterHours).toHaveLength(24);
      expect(s.days).toBeGreaterThanOrEqual(220);
      expect(s.over).toBeLessThanOrEqual(s.days);
      expect(s.worst[1]).toBeGreaterThan(s.best[1]);
      expect(s.worst[0] <= STATION_YEAR_META.end).toBe(true);
    }
  });

  it('ranks by average, most polluted first, and leaves out monitors that do not follow the region', () => {
    const ranked = STATION_YEARS.filter((s) => s.rank !== null).sort((a, b) => a.rank! - b.rank!);
    expect(ranked.map((s) => s.avg)).toEqual(ranked.map((s) => s.avg).sort((a, b) => b - a));
    expect(ranked.at(-1)!.rank!).toBeLessThanOrEqual(STATION_YEAR_META.ranked);
    expect(stationYear('faridabad-sec11')!.rank).toBeNull();
  });

  it('finds the cleanest three hours in a row and the dirtiest hour', () => {
    const hours = Array.from({ length: 24 }, (_, h) => (h >= 14 && h < 17 ? 50 : 100 + h));
    expect(cleanestHours(hours)).toEqual({ from: 14, to: 17, pm25: 50 });
    expect(dirtiestHour(hours)).toBe(23);
    const lateNight = Array.from({ length: 24 }, (_, h) => (h >= 21 ? 10 : 100));
    expect(cleanestHours(lateNight)).toEqual({ from: 21, to: 24, pm25: 10 });
  });

  it('writes the year in plain sentences', () => {
    const y = stationYear('noida-sec62')!;
    const text = yearSentences('Noida Sector 62', y).join(' ');
    expect(text).toContain('averaged 82 µg/m³');
    expect(text).toContain('8 November, Diwali, at 393');
    expect(text).toContain(`number ${y.rank} of ${STATION_YEAR_META.ranked}`);
    expect(winterHoursSentence('Noida Sector 62', y)).toContain('cleanest from 3 pm to 6 pm');
    expect(yearSentences('Faridabad Sector 11', stationYear('faridabad-sec11')!).join(' ')).toContain('out of our ranking');
  });
});
