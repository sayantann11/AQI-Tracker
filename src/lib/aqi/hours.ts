import { hourLabel } from './area-insights';

export interface HourSpan {
  from: number;
  /** Hour the span ends at, 1 to 24 */
  to: number;
  pm25: number;
}

/** The three hours in a row with the lowest average, from 24 hourly values. */
export function cleanestHours(hours: number[]): HourSpan {
  let from = 0;
  const sum = (h: number) => hours[h] + hours[h + 1] + hours[h + 2];
  for (let h = 1; h <= 21; h++) if (sum(h) < sum(from)) from = h;
  return { from, to: from + 3, pm25: Math.round(sum(from) / 3) };
}

export const dirtiestHour = (hours: number[]): number => hours.indexOf(Math.max(...hours));

/** "3 pm", "noon", "midnight" */
export const clockLabel = (h: number): string => (h % 24 === 0 ? 'midnight' : h === 12 ? 'noon' : hourLabel(h));

/** "3 pm to 6 pm" */
export const spanLabel = (s: Pick<HourSpan, 'from' | 'to'>): string => `${clockLabel(s.from)} to ${clockLabel(s.to)}`;

/** "3 to 6 pm", or "noon to 3 pm" and "11 am to 2 pm" when the two ends need their own label. */
export function shortSpan(s: Pick<HourSpan, 'from' | 'to'>): string {
  const [a, b] = [clockLabel(s.from), clockLabel(s.to)];
  const [n, half] = a.split(' ');
  return half && b.endsWith(half) ? `${n} to ${b}` : `${a} to ${b}`;
}
