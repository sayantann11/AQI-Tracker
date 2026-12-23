import { describe, it, expect } from 'vitest';
import { cigarettesPerDay, whoMultiple, activityAdvice, findBestWindow, formatHour } from '../src/lib/aqi/exposure';
import { nextDay } from '../src/lib/providers/forecast';

describe('cigarette meter', () => {
  it('uses 22 µg/m³ per cigarette', () => {
    expect(cigarettesPerDay(22)).toBe(1);
    expect(cigarettesPerDay(220)).toBe(10);
    expect(cigarettesPerDay(100)).toBe(4.5);
  });
  it('returns null for missing or invalid values', () => {
    expect(cigarettesPerDay(null)).toBeNull();
    expect(cigarettesPerDay(-5)).toBeNull();
    expect(cigarettesPerDay(NaN)).toBeNull();
  });
  it('compares with the WHO 24h guideline of 15', () => {
    expect(whoMultiple(150)).toBe(10);
  });
});

describe('activity traffic light', () => {
  it('is all green when good and all red when poor or worse', () => {
    expect(activityAdvice('good').map((a) => a.light)).toEqual(['green', 'green', 'green']);
    for (const id of ['poor', 'very_poor', 'severe'] as const) {
      expect(activityAdvice(id).every((a) => a.light === 'red')).toBe(true);
    }
  });
  it('warns sensitive groups first', () => {
    expect(activityAdvice('satisfactory').map((a) => a.light)).toEqual(['green', 'green', 'yellow']);
    expect(activityAdvice('moderate')[2].light).toBe('red');
  });
});

const series = (startHour: number, values: number[]) =>
  values.map((pm25, i) => {
    const h = (startHour + i) % 24;
    const day = startHour + i >= 24 ? '04' : '03';
    return { time: `2026-12-${day}T${String(h).padStart(2, '0')}:00`, pm25 };
  });

describe('best window hour', () => {
  it('finds the cleanest 2 consecutive daytime hours', () => {
    // 6 AM .. 5 AM next day; cleanest pair is 15:00-17:00
    const vals = [300, 290, 280, 260, 240, 220, 200, 180, 150, 120, 110, 160, 200, 250, 280, 300, 320, 330, 340, 350, 360, 370, 380, 390];
    const w = findBestWindow(series(6, vals))!;
    expect(w.start).toBe('2026-12-03T15:00');
    expect(w.end).toBe('2026-12-03T17:00');
    expect(w.avgPm25).toBe(115);
    expect(w.improvementPct).toBeGreaterThan(50);
  });
  it('skips night hours even if they are cleaner', () => {
    const vals = Array.from({ length: 24 }, (_, i) => (i >= 17 ? 10 : 200 - i)); // 23:00 onwards very clean
    const w = findBestWindow(series(6, vals))!;
    expect(Number(w.start.slice(11, 13))).toBeGreaterThanOrEqual(6);
    expect(Number(w.end.slice(11, 13))).toBeLessThanOrEqual(22);
  });
  it('returns null with no data', () => {
    expect(findBestWindow([])).toBeNull();
  });
  it('formats hours', () => {
    expect(formatHour('2026-12-03T00:00')).toBe('12 AM');
    expect(formatHour('2026-12-03T14:00')).toBe('2 PM');
    expect(formatHour('2026-12-03T12:00')).toBe('12 PM');
  });
});

describe('nextDay', () => {
  it('drops past hours and nulls, and stops after 24 hours', () => {
    const now = Date.parse('2026-12-03T05:00:00Z') / 3600_000; // 10:30 IST
    const out = nextDay({ start: now - 1, values: [100, 110, null, ...Array.from({ length: 40 }, () => 130)] }, now);
    expect(out.slice(0, 2)).toEqual([{ time: '2026-12-03T10:00', pm25: 110 }, { time: '2026-12-03T12:00', pm25: 130 }]);
    expect(out).toHaveLength(23);
  });
});
