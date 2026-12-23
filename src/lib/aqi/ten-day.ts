import model from '../fixtures/forecast-model.json';
import type { AQICategoryInfo } from '@/types/aqi';
import type { HourlySeries } from '../providers/om-files';
import { calculateSubIndex } from './calculator';
import { getAQICategory } from './category';

/**
 * AQI for the next 10 days, from the reading now plus forecasts of the weather (ECMWF) and of smoke and dust (CAMS).
 *
 * For each day ahead a linear formula gives log(PM that day / PM now). The formulas were fitted on hourly readings of
 * 514 official monitors since January 2025, and tested on 81 days of autumn 2026 that they had not seen, with the
 * forecasts that were available each morning. North India and the rest of the country have their own.
 */
export const FORECAST_DAYS = 10;

/** Hours since 1970 on the Indian clock. The models' UTC hours start on the half hour there; hour 0 takes 23:30. */
const IST_SHIFT = 6;
export const istHour = (now: number): number => Math.floor(now / 3600_000 + 5.5);
export const utcHourOf = (ist: number): number => ist - IST_SHIFT;

/** What the models say for one place: from 24 hours ago to the end of the tenth day ahead, all starting together. */
export interface PlaceModels {
  boundaryLayer: HourlySeries;
  windU: HourlySeries;
  windV: HourlySeries;
  rain: HourlySeries;
  temperature: HourlySeries;
  /** About 5 days ahead only; null when it could not be read */
  pm25: HourlySeries | null;
  pm10: HourlySeries | null;
}

export type Particle = 'pm25' | 'pm10';

/** log(PM that day / PM now) = constant + slope · L + curve · L² with L = log(PM now) */
interface Change {
  constant: number;
  slope: number;
  curve: number;
}

export interface OutlookDay {
  /** 1 is tomorrow */
  ahead: number;
  /** "2026-12-24" */
  date: string;
  change: Record<Particle, Change>;
  /** Average wind speed, km/h */
  wind: number;
  /** Total, mm */
  rain: number;
}

export interface Outlook {
  north: boolean;
  /** Average wind of the last 24 hours, km/h */
  windNow: number;
  days: OutlookDay[];
}

/** Hourly value on the Indian clock; NaN when the model has none. */
const at = (s: HourlySeries, ist: number): number => s.values[utcHourOf(ist) - s.start] ?? NaN;

function mean(from: number, to: number, value: (ist: number) => number, share = 0.6): number {
  let sum = 0;
  let n = 0;
  for (let h = from; h < to; h++) {
    const v = value(h);
    if (Number.isFinite(v)) {
      sum += v;
      n++;
    }
  }
  return n >= share * (to - from) ? sum / n : NaN;
}

const LOWEST_LAYER_M = 20;

/** The eight weather numbers the formulas use, for the 24 hours from `from`. */
function weather(m: PlaceModels, from: number): number[] {
  const to = from + 24;
  const speed = (h: number) => Math.hypot(at(m.windU, h), at(m.windV, h));
  const layer = (h: number) => Math.max(at(m.boundaryLayer, h), LOWEST_LAYER_M);
  const only = (test: (clock: number) => boolean, value: (h: number) => number) => (h: number) => (test(h % 24) ? value(h) : NaN);
  const afternoon = (c: number) => c >= 11 && c <= 17;
  const night = (c: number) => c < 8 || c > 18;
  const rain = mean(from, to, (h) => at(m.rain, h)) * 24;
  return [
    Math.log(mean(from, to, speed) + 0.3),
    Math.log(mean(from, to, only(afternoon, layer), 0.2)),
    Math.log(mean(from, to, only(night, layer), 0.35)),
    Math.log(mean(from, to, only(night, speed), 0.35) + 0.3),
    Math.log1p(Math.max(rain, 0)),
    mean(from, to, (h) => at(m.temperature, h)) / 10,
    mean(from, to, (h) => at(m.windU, h)) / 3,
    mean(from, to, (h) => at(m.windV, h)) / 3,
  ];
}

/** Position of the season in the year, in radians, as the formulas were fitted. */
function season(day: number): number {
  const JAN_1_2025 = 20089; // days since 1970
  return (2 * Math.PI * ((day - JAN_1_2025 + 1) % 365.25)) / 365.25;
}

const dot = (weights: number[], values: number[]) => values.reduce((sum, v, i) => sum + v * weights[i], 0);

export const isNorth = (lat: number, lng: number): boolean => lat > 24 && lng < 89;

/** What the weather will do to the air at a place, day by day. Days the models don't cover are left out. */
export function buildOutlook(m: PlaceModels, lat: number, lng: number, now: number): Outlook {
  const t = istHour(now);
  const today = Math.floor(t / 24);
  const region = isNorth(lat, lng) ? 'north' : 'rest';
  const last24 = weather(m, t - 24);
  const smokeNow = { pm25: m.pm25 ? mean(t - 24, t, (h) => at(m.pm25!, h)) : NaN, pm10: m.pm10 ? mean(t - 24, t, (h) => at(m.pm10!, h)) : NaN };
  const place = [lat / 10, lng / 10, (lat * lng) / 1000, lat ** 2 / 1000];

  const days = Array.from({ length: FORECAST_DAYS }, (_, i): OutlookDay | null => {
    const ahead = i + 1;
    const from = (today + ahead) * 24;
    const that = weather(m, from);
    const w = season(today + ahead);
    const shared = [...place, Math.cos(w), Math.sin(w), Math.cos(2 * w), Math.sin(2 * w), ...last24, ...that, ...weather(m, from - 24)];
    if (!shared.every(Number.isFinite)) return null;

    const change = (p: Particle): Change => {
      const series = m[p];
      const smokeThen = series && ahead <= model.smoke.length ? mean(from, from + 24, (h) => at(series, h)) : NaN;
      if (smokeThen > 0 && smokeNow[p] > 0) {
        const c = model.smoke[i][region][p];
        const [c0, cL, cL2, ...rest] = c;
        const [cTrend, cLevel] = rest.slice(shared.length);
        const trend = Math.log(Math.min(Math.max(smokeThen / smokeNow[p], 0.2), 5));
        return { constant: c0 + dot(rest, shared) + cTrend * trend + cLevel * Math.log(Math.max(smokeNow[p], 1)), slope: cL - cLevel, curve: cL2 / 10 };
      }
      const [c0, cL, cL2, ...rest] = model.weather[i][region][p];
      return { constant: c0 + dot(rest, shared), slope: cL, curve: cL2 / 10 };
    };

    return {
      ahead,
      date: new Date((today + ahead) * 86400_000).toISOString().slice(0, 10),
      change: { pm25: change('pm25'), pm10: change('pm10') },
      wind: mean(from, from + 24, (h) => Math.hypot(at(m.windU, h), at(m.windV, h))) * 3.6,
      rain: mean(from, from + 24, (h) => at(m.rain, h)) * 24,
    };
  });

  return {
    north: region === 'north',
    windNow: mean(t - 24, t, (h) => Math.hypot(at(m.windU, h), at(m.windV, h))) * 3.6,
    days: days.filter((d): d is OutlookDay => d !== null),
  };
}

/** Expected concentration (µg/m³) on a day when the 24-hour average is `value` now. */
export function expectedPm(day: OutlookDay, particle: Particle, value: number): number {
  if (value <= 1) return value;
  const { constant, slope, curve } = day.change[particle];
  const L = Math.log(value);
  return value * Math.exp(Math.min(Math.max(constant + slope * L + curve * L * L, -2), 2));
}

/** A monitor's reading now: 24-hour averages in µg/m³ and the highest sub-index among its gases. */
export interface ReadingNow {
  pm25: number | null;
  pm10: number | null;
  gases: number | null;
}

export interface ForecastDay {
  date: string;
  ahead: number;
  aqi: number;
  /** 8 of 10 days in the test ended between these */
  low: number;
  high: number;
  category: AQICategoryInfo;
  /** km/h */
  wind: number;
  /** mm */
  rain: number;
}

/** A forecast is not good to a single point: tens above 100, fives below. */
const rounded = (aqi: number): number => (aqi >= 100 ? Math.round(aqi / 10) * 10 : Math.round(aqi / 5) * 5);

const average = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length;

/**
 * Average AQI over the monitors for each coming day. Gases are held at their present level: they rarely set the AQI.
 * The range comes from how far the test forecasts were off; a city average is easier to forecast than one monitor.
 */
export function forecastDays(outlook: Outlook, readings: ReadingNow[], level: 'station' | 'city'): ForecastDay[] {
  const usable = readings.filter((r) => r.pm25 !== null || r.pm10 !== null);
  if (usable.length === 0) return [];
  return outlook.days.map((day) => {
    const [down, up] = model.range[day.ahead - 1][level][outlook.north ? 'north' : 'rest'];
    const aqi = (shift: number) =>
      rounded(
        average(
          usable.map((r) =>
            Math.max(
              ...(['pm25', 'pm10'] as const).map((p) => (r[p] === null ? 0 : calculateSubIndex(p, Math.round(expectedPm(day, p, r[p]!) * Math.exp(shift))) ?? 0)),
              r.gases ?? 0
            )
          )
        )
      );
    const value = aqi(0);
    return { date: day.date, ahead: day.ahead, aqi: value, low: aqi(-down), high: aqi(up), category: getAQICategory(value), wind: Math.round(day.wind), rain: Math.round(day.rain * 10) / 10 };
  });
}

export const FORECAST_CHECK = model.check;
export const FORECAST_META = model.meta;
