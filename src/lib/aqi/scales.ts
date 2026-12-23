import { calculateSubIndex, concentrationFromSubIndex } from './calculator';

/** US EPA breakpoints for 24-hour PM2.5, as revised in May 2024. */
const US_PM25: [cLow: number, cHigh: number, iLow: number, iHigh: number][] = [
  [0, 9, 0, 50],
  [9.1, 35.4, 51, 100],
  [35.5, 55.4, 101, 150],
  [55.5, 125.4, 151, 200],
  [125.5, 225.4, 201, 300],
  [225.5, 325.4, 301, 500],
];

export type AqiScale = 'in' | 'us';

/** US AQI for a PM2.5 level. Above 325.4 µg/m³ the last band's slope carries on, as the EPA specifies. */
export function usAqiFromPm25(pm25: number): number {
  const c = Math.max(0, Math.floor(pm25 * 10) / 10);
  const [cLow, cHigh, iLow, iHigh] = US_PM25.find((b) => c <= b[1]) ?? US_PM25[US_PM25.length - 1];
  return Math.round(((iHigh - iLow) / (cHigh - cLow)) * (c - cLow) + iLow);
}

export function pm25FromUsAqi(aqi: number): number {
  const [cLow, cHigh, iLow, iHigh] = US_PM25.find((b) => aqi <= b[3]) ?? US_PM25[US_PM25.length - 1];
  return Math.max(0, cLow + ((aqi - iLow) * (cHigh - cLow)) / (iHigh - iLow));
}

/** PM2.5 behind an AQI number, when PM2.5 is the pollutant that sets it. India's scale stops at 500. */
export const pm25FromAqi = (aqi: number, scale: AqiScale): number =>
  scale === 'us' ? pm25FromUsAqi(aqi) : concentrationFromSubIndex('pm25', aqi) ?? 0;

export const indiaAqiFromPm25 = (pm25: number): number => calculateSubIndex('pm25', Math.round(pm25)) ?? 0;
