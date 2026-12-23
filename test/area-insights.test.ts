import { describe, it, expect } from 'vitest';
import {
  compassDirection,
  summarizeWeek,
  hourLabel,
  dayLabel,
  liveSentences,
  weekSentences,
} from '../src/lib/aqi/area-insights';
import { lastWeek } from '../src/lib/providers/forecast';

const hours = (date: string, f: (h: number) => number) =>
  Array.from({ length: 24 }, (_, h) => ({ time: `${date}T${String(h).padStart(2, '0')}:00`, pm25: f(h) }));

describe('compassDirection', () => {
  it('gives the eight main directions', () => {
    expect(compassDirection(28.5, 77.2, 28.6, 77.2)).toBe('north');
    expect(compassDirection(28.5, 77.2, 28.4, 77.2)).toBe('south');
    expect(compassDirection(28.5, 77.2, 28.5, 77.3)).toBe('east');
    expect(compassDirection(28.5, 77.2, 28.6, 77.3)).toBe('north-east');
  });
});

describe('summarizeWeek', () => {
  it('averages full days, counts days over the limit and finds the clean and dirty hours', () => {
    const pts = [
      ...hours('2026-12-08', (h) => 40 + h),
      ...hours('2026-12-09', (h) => 100 + h),
      ...hours('2026-12-10', (h) => 70 + h),
      ...hours('2026-12-11', () => 50).slice(0, 5), // part day, left out
    ];
    const w = summarizeWeek(pts)!;
    expect(w.days.map((d) => d.date)).toEqual(['2026-12-08', '2026-12-09', '2026-12-10']);
    expect(w.worst.date).toBe('2026-12-09');
    expect(w.cleanest.date).toBe('2026-12-08');
    expect(w.daysOverLimit).toBe(2);
    expect(w.cleanestHour).toBe(0);
    expect(w.dirtiestHour).toBe(23);
  });

  it('returns null with fewer than 3 full days', () => {
    expect(summarizeWeek(hours('2026-12-08', () => 10))).toBeNull();
  });
});

describe('labels', () => {
  it('formats hours and days', () => {
    expect(hourLabel(0)).toBe('12 am');
    expect(hourLabel(6)).toBe('6 am');
    expect(hourLabel(12)).toBe('12 pm');
    expect(hourLabel(23)).toBe('11 pm');
    expect(dayLabel('2026-12-08')).toBe('Tue 8 Dec');
  });
});

describe('sentences', () => {
  const near = [
    { label: 'R K Puram, Delhi', km: 2.3, direction: 'north', aqi: 310, category: 'Very Poor', pm25: 180, pollutant: 'PM2.5' },
    { label: 'Okhla, Delhi', km: 4.1, direction: 'east', aqi: 350, category: 'Very Poor', pm25: 200, pollutant: 'PM10' },
  ];
  it('describes the nearest station, the range and the city comparison', () => {
    const t = liveSentences('Saket', 'Delhi', near, { aqi: 325, category: 'Very Poor' }, 300).join(' ');
    expect(t).toContain('R K Puram, Delhi, is 2.3 km to the north and reads AQI 310 (Very Poor), with PM2.5 as the main pollutant.');
    expect(t).toContain('from 310 to 350, highest at Okhla, Delhi.');
    expect(t).toContain('AQI 325 (Very Poor), 25 points above the Delhi average of 300.');
  });
  it('says nothing when no station is live', () => {
    expect(liveSentences('Saket', 'Delhi', near.map((n) => ({ ...n, aqi: null })), null, null)).toEqual([]);
  });
  it('describes the week', () => {
    const w = summarizeWeek([...hours('2026-12-08', () => 30), ...hours('2026-12-09', () => 90), ...hours('2026-12-10', () => 45)])!;
    const t = weekSentences('Saket', w).join(' ');
    expect(t).toContain('averaged 55 µg/m³, and 1 of them went over');
    expect(t).toContain('The worst day was Wed 9 Dec at 90 µg/m³');
  });
});

describe('lastWeek', () => {
  it('keeps only the 7 days before now, in IST, without gaps in the model', () => {
    const now = Date.parse('2026-12-14T06:00:00Z') / 3600_000; // 11:30 IST
    const values = Array.from({ length: 200 }, () => 50 as number | null);
    values[190 - 1] = null; // 05:00 UTC, one hour ago
    const out = lastWeek({ start: now - 190, values }, now);
    expect(out).toHaveLength(7 * 24 - 1);
    expect(out[out.length - 1]).toEqual({ time: '2026-12-14T09:00', pm25: 50 });
  });
});
