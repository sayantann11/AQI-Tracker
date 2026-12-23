import { describe, it, expect } from 'vitest';
import sample from './fixtures/forecast-mandir-marg.json';
import { buildOutlook, expectedPm, forecastDays, istHour, type ForecastDay, type PlaceModels } from '../src/lib/aqi/ten-day';
import { ifsCell } from '../src/lib/providers/ecmwf';
import { getAQICategory } from '../src/lib/aqi/category';
import { FORECAST_CITIES, forecastCity, forecastRecord } from '../src/lib/forecast-cities';
import { firstBetterDay, fullDay, outlookSentences, shortDay, tomorrowSentences, type TenDayView } from '../src/lib/ten-day-text';

const series = (values: (number | null)[]) => ({ start: sample.start, values });
const { blh, u, v, rain, temp, pm25, pm10 } = sample.series;
const models: PlaceModels = {
  boundaryLayer: series(blh),
  windU: series(u),
  windV: series(v),
  rain: series(rain),
  temperature: series(temp),
  pm25: series(pm25),
  pm10: series(pm10),
};
/** 7 am IST on 5 December 2026 */
const now = Date.parse('2026-12-05T01:30:00Z');

describe('10-day forecast', () => {
  const outlook = buildOutlook(models, sample.lat, sample.lng, now);

  it('counts hours on the Indian clock', () => {
    expect(istHour(now) % 24).toBe(7);
    expect(istHour(Date.parse('2026-12-04T18:29:00Z')) % 24).toBe(23);
    expect(istHour(Date.parse('2026-12-04T18:30:00Z')) % 24).toBe(0);
  });

  it('gives the same values as the Python code that fitted it', () => {
    expect(outlook.days.map((d) => d.date)).toEqual(Array.from({ length: 10 }, (_, i) => `2026-12-${String(6 + i).padStart(2, '0')}`));
    outlook.days.forEach((d, i) => {
      expect(Math.abs(expectedPm(d, 'pm25', sample.pm25) - sample.expected[i].pm25)).toBeLessThan(0.6);
      expect(Math.abs(expectedPm(d, 'pm10', sample.pm10) - sample.expected[i].pm10)).toBeLessThan(0.9);
    });
  });

  it('still works for all 10 days without the smoke model', () => {
    const plain = buildOutlook({ ...models, pm25: null, pm10: null }, sample.lat, sample.lng, now);
    expect(plain.days).toHaveLength(10);
    const pm = expectedPm(plain.days[0], 'pm25', sample.pm25);
    expect(pm).toBeGreaterThan(60);
    expect(pm).toBeLessThan(220);
  });

  it('leaves out days the weather model does not cover', () => {
    const short = (s: { start: number; values: (number | null)[] }) => ({ ...s, values: s.values.slice(0, 24 * 5) });
    const part = buildOutlook({ ...models, boundaryLayer: short(models.boundaryLayer), windU: short(models.windU) }, sample.lat, sample.lng, now);
    expect(part.days.map((d) => d.ahead)).toEqual([1, 2, 3]);
  });

  it('turns readings into a rounded AQI with a range around it', () => {
    const days = forecastDays(outlook, [{ pm25: 130, pm10: 182, gases: 40 }, { pm25: null, pm10: null, gases: 90 }], 'station');
    expect(days).toHaveLength(10);
    for (const d of days) {
      expect(d.aqi % 5).toBe(0);
      expect(d.low).toBeLessThan(d.aqi);
      expect(d.high).toBeGreaterThan(d.aqi);
      expect(d.category.id).toBe(getAQICategory(d.aqi).id);
    }
    expect(days[0].aqi).toBe(310);
    // a gas that sets the AQI now keeps setting it
    expect(Math.min(...forecastDays(outlook, [{ pm25: 20, pm10: 30, gases: 140 }], 'station').map((d) => d.aqi))).toBe(140);
    expect(forecastDays(outlook, [{ pm25: null, pm10: null, gases: 90 }], 'station')).toEqual([]);
  });

  it('gives a city average a tighter range than one monitor', () => {
    const r = [{ pm25: 130, pm10: 182, gases: null }];
    const [one, city] = (['station', 'city'] as const).map((level) => forecastDays(outlook, r, level)[0]);
    expect(city.high - city.low).toBeLessThan(one.high - one.low);
  });
});

describe('weather model grid', () => {
  it('finds the point nearest to a place', () => {
    // this row of the O1280 grid has a point every 0.1026° of longitude
    const { x } = ifsCell(28.6139, 77.209);
    const row = Math.round(1279.5 - 28.6139 / (180 / 2560.5));
    expect(x - (2 * row * row + 18 * row)).toBe(Math.round(77.209 / (360 / (20 + 4 * row))));
    expect(ifsCell(28.6139, 77.209 + 0.1).x).toBe(x + 1);
  });
});

const day = (ahead: number, aqi: number, extra: Partial<ForecastDay> = {}): ForecastDay => ({
  date: `2026-12-${String(23 + ahead).padStart(2, '0')}`,
  ahead,
  aqi,
  low: aqi - 60,
  high: aqi + 50,
  category: getAQICategory(aqi),
  wind: 5,
  rain: 0,
  ...extra,
});
const view = (nowAqi: number, aqis: number[]): TenDayView => ({ now: nowAqi, windNow: 5, days: aqis.map((a, i) => day(i + 1, a)) });

describe('forecast in words', () => {
  it('names the days', () => {
    expect(fullDay('2026-12-24')).toBe('Thursday 24 December');
    expect(shortDay('2027-01-02')).toBe('Sat 2 Jan');
  });

  it('answers what the AQI will be tomorrow', () => {
    expect(tomorrowSentences('Delhi', view(340, [310]))).toEqual([
      'Tomorrow, Thursday 24 December, the AQI in Delhi should be about 310 (Very Poor), most likely between 250 and 360.',
      'It is 340 now, so the air should get better.',
    ]);
    expect(tomorrowSentences('Delhi', view(315, [310]))[1]).toBe('That is close to the present 315.');
    expect(tomorrowSentences('Pune', view(90, [130]))[1]).toBe('It is 90 now, so the air should get worse.');
  });

  it('says when the air should improve, and why', () => {
    const f = view(340, [330, 340, 330, 240, 180, 220]);
    f.days[3] = day(4, 240, { wind: 11, rain: 6 });
    expect(firstBetterDay(f)?.aqi).toBe(240);
    expect(outlookSentences('Delhi', f)).toEqual([
      'The first clear improvement in Delhi should come on Sunday 27 December: the AQI falls to about 240 (Poor), as the wind picks up and rain falls.',
      'Monday 28 December looks best of all, at about 180 (Moderate).',
    ]);
  });

  it('warns when it gets worse first', () => {
    expect(outlookSentences('Delhi', view(300, [350, 340, 190])).at(-1)).toBe('Before that it could get worse, to about 350 on Thursday 24 December.');
    expect(outlookSentences('Delhi', view(300, [190, 250, 340])).at(-1)).toBe('After that it could get worse again, to about 340 on Saturday 26 December.');
  });

  it('is plain when no improvement is in sight', () => {
    expect(outlookSentences('Delhi', view(340, [330, 350, 340]))).toEqual([
      'We see no clear improvement in Delhi in the next 3 days. The AQI should stay between about 330 and 350.',
    ]);
  });

  it('says how long clean air lasts', () => {
    expect(outlookSentences('Bengaluru', view(70, [75, 80, 60]))[0]).toBe(
      'The AQI in Bengaluru should stay at 100 or less for the next 3 days. The highest value we expect is about 80, on Friday 25 December.'
    );
    expect(outlookSentences('Pune', view(90, [95, 130]))[0]).toBe('The AQI in Pune should go above 100 on Friday 25 December, to about 130 (Moderate).');
  });
});

describe('forecast cities', () => {
  it('all exist, once, with a record of ten days', () => {
    expect(new Set(FORECAST_CITIES.map((c) => c.key)).size).toBe(FORECAST_CITIES.length);
    for (const c of FORECAST_CITIES) {
      const r = forecastRecord(c.key);
      expect(r.error, c.key).toHaveLength(10);
      expect(r.near, c.key).toHaveLength(10);
    }
    expect(forecastRecord('delhi').own).toBe(true);
    expect(forecastRecord('faridabad').own).toBe(false);
    expect(forecastCity('nowhere')).toBeUndefined();
  });
});
