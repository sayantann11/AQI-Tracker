import type { ForecastDay } from './aqi/ten-day';
import { getAQICategory } from './aqi/category';

/** What the sentences need: the AQI now, the wind of the last 24 hours (km/h) and the coming days. */
export interface TenDayView {
  now: number;
  windNow: number;
  days: ForecastDay[];
}

const dateParts = (date: string, style: 'long' | 'short') =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString('en-GB', { weekday: style, day: 'numeric', month: style, timeZone: 'UTC' }).replace(',', '');

/** "Thursday 24 December" */
export const fullDay = (date: string): string => dateParts(date, 'long');
/** "Thu 24 Dec" */
export const shortDay = (date: string): string => dateParts(date, 'short');

const label = (aqi: number) => getAQICategory(aqi).label;

/** Position of an AQI among the six categories, 0 = Good */
const band = (aqi: number): number => [50, 100, 200, 300, 400].filter((top) => aqi > top).length;

/** The AQI expected tomorrow, and how that compares with now. */
export function tomorrowSentences(name: string, f: TenDayView): string[] {
  const t = f.days[0];
  const change = t.aqi - f.now;
  const small = Math.abs(change) < Math.max(10, f.now * 0.06);
  return [
    `Tomorrow, ${fullDay(t.date)}, the AQI in ${name} should be about ${t.aqi} (${label(t.aqi)}), most likely between ${t.low} and ${t.high}.`,
    small ? `That is close to the present ${f.now}.` : `It is ${f.now} now, so the air should get ${change < 0 ? 'better' : 'worse'}.`,
  ];
}

/** ", as the wind picks up and rain falls": why a day is cleaner than now */
function reason(day: ForecastDay, windNow: number): string {
  const parts = [
    ...(day.wind >= windNow * 1.25 && day.wind - windNow >= 2 ? ['the wind picks up'] : []),
    ...(day.rain >= 2 ? ['rain falls'] : []),
  ];
  return parts.length > 0 ? `, as ${parts.join(' and ')}` : '';
}

const lowest = (days: ForecastDay[]) => days.reduce((a, b) => (b.aqi < a.aqi ? b : a));
const highest = (days: ForecastDay[]) => days.reduce((a, b) => (b.aqi > a.aqi ? b : a));

/** First day that is clearly better than now: a better category and at least 15% lower. */
export const firstBetterDay = (f: TenDayView): ForecastDay | undefined =>
  f.days.find((d) => band(d.aqi) < band(f.now) && d.aqi <= f.now * 0.85);

/** When the air should improve, or how long it stays clean. */
export function outlookSentences(name: string, f: TenDayView): string[] {
  const best = lowest(f.days);
  const worst = highest(f.days);
  const count = f.days.length;

  if (f.now <= 100) {
    const bad = f.days.find((d) => d.aqi > 100);
    return bad
      ? [`The AQI in ${name} should go above 100 on ${fullDay(bad.date)}, to about ${bad.aqi} (${label(bad.aqi)}).`]
      : [`The AQI in ${name} should stay at 100 or less for the next ${count} days. The highest value we expect is about ${worst.aqi}, on ${fullDay(worst.date)}.`];
  }

  const better = firstBetterDay(f);
  if (!better) {
    return [
      `We see no clear improvement in ${name} in the next ${count} days. The AQI should stay between about ${best.aqi} and ${worst.aqi}.`,
      ...(best.aqi <= f.now * 0.92 ? [`${fullDay(best.date)} looks best, at about ${best.aqi} (${label(best.aqi)}).`] : []),
    ];
  }
  return [
    `The first clear improvement in ${name} should come on ${fullDay(better.date)}: the AQI falls to about ${better.aqi} (${label(better.aqi)})${reason(better, f.windNow)}.`,
    ...(best.date !== better.date && best.aqi < better.aqi
      ? [`${fullDay(best.date)} looks best of all, at about ${best.aqi} (${label(best.aqi)}).`]
      : []),
    ...(worst.aqi >= f.now * 1.1
      ? [`${worst.date < better.date ? 'Before that it could get worse' : 'After that it could get worse again'}, to about ${worst.aqi} on ${fullDay(worst.date)}.`]
      : []),
  ];
}
