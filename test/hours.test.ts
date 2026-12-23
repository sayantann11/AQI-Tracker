import { describe, expect, it } from 'vitest';
import { cleanestHours, clockLabel, dirtiestHour, shortSpan, spanLabel } from '../src/lib/aqi/hours';
import { CITY_HOURS, cityHours, cityHoursSentences, seasonSentence } from '../src/lib/city-hours';
import { OTHER_CITY_BY_KEY } from '../src/lib/fixtures/other-cities';

const day = (value: (h: number) => number) => Array.from({ length: 24 }, (_, h) => value(h));

describe('hours of the day', () => {
  it('finds the cleanest three hours in a row and the dirtiest hour', () => {
    const hours = day((h) => (h >= 14 && h < 17 ? 50 : 100 + h));
    expect(cleanestHours(hours)).toEqual({ from: 14, to: 17, pm25: 50 });
    expect(dirtiestHour(hours)).toBe(23);
    expect(cleanestHours(day((h) => (h >= 21 ? 10 : 100)))).toEqual({ from: 21, to: 24, pm25: 10 });
  });

  it('names hours the way people say them', () => {
    expect(clockLabel(0)).toBe('midnight');
    expect(spanLabel({ from: 12, to: 15 })).toBe('noon to 3 pm');
    expect(spanLabel({ from: 21, to: 24 })).toBe('9 pm to midnight');
    expect(shortSpan({ from: 15, to: 18 })).toBe('3 to 6 pm');
    expect(shortSpan({ from: 11, to: 14 })).toBe('11 am to 2 pm');
    expect(shortSpan({ from: 12, to: 15 })).toBe('noon to 3 pm');
  });
});

describe('hours of the day in each city', () => {
  it('has a page and 24 plausible values for every city', () => {
    const ncr = ['delhi', 'noida', 'gurugram', 'ghaziabad', 'faridabad'];
    expect(new Set(CITY_HOURS.map((c) => c.key)).size).toBe(CITY_HOURS.length);
    for (const c of CITY_HOURS) {
      expect(OTHER_CITY_BY_KEY[c.key] || ncr.includes(c.key), c.key).toBeTruthy();
      for (const hours of [c.winter, c.summer, c.rain]) {
        if (!hours) continue;
        expect(hours, c.key).toHaveLength(24);
        expect(Math.min(...hours), c.key).toBeGreaterThan(0);
        expect(Math.max(...hours), c.key).toBeLessThan(500);
      }
    }
  });

  it('says when the air is cleanest', () => {
    const text = cityHoursSentences(cityHours('delhi')!).join(' ');
    expect(text).toContain('In winter, the air in Delhi is usually cleanest from 3 pm to 6 pm');
    expect(text).toContain('At 7 am, when many people walk');
  });

  it('does not invent a best hour when the day is flat', () => {
    expect(seasonSentence('rain', day((h) => 20 + (h % 3)))).toBe(
      'In the monsoon months, July to September, the hour makes little difference: PM2.5 stays between 20 and 22.'
    );
    expect(seasonSentence('summer', day((h) => (h >= 14 && h < 17 ? 20 : 40)))).toContain('cleanest from 2 pm to 5 pm, at 20');
  });
});
