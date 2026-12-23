import check from './fixtures/forecast-check.json';
import { FORECAST_CHECK } from './aqi/ten-day';
import { CITY_CENTERS } from './places';
import { OTHER_CITY_BY_KEY } from './fixtures/other-cities';

/** Cities with their own page under /aqi-forecast, the most searched first. All have at least three monitors. */
const KEYS = [
  'delhi', 'noida', 'gurugram', 'ghaziabad', 'faridabad', 'greater-noida', 'mumbai', 'bengaluru', 'kolkata', 'hyderabad', 'chennai', 'pune',
  'ahmedabad', 'lucknow', 'patna', 'jaipur', 'kanpur', 'chandigarh', 'agra', 'varanasi', 'prayagraj', 'meerut', 'nagpur', 'bhopal', 'navi-mumbai',
  'thane', 'nashik', 'jodhpur', 'gwalior', 'kota', 'moradabad', 'howrah', 'aurangabad', 'pimpri-chinchwad', 'gandhinagar', 'asansol', 'durgapur',
  'vijayawada',
];

/** Listed in the main sitemap; the rest are linked from the hub */
export const MAIN_FORECAST_CITIES = 16;

export interface ForecastCity {
  key: string;
  name: string;
  lat: number;
  lng: number;
}

export const FORECAST_CITIES: ForecastCity[] = KEYS.map((key) => {
  const ncr = CITY_CENTERS[key];
  if (ncr) return { key, ...ncr };
  const c = OTHER_CITY_BY_KEY[key];
  return { key, name: c.name, lat: c.latitude, lng: c.longitude };
});

const BY_KEY = new Map(FORECAST_CITIES.map((c) => [c.key, c]));
export const forecastCity = (key: string): ForecastCity | undefined => BY_KEY.get(key);

/** Link to a city's full forecast from its other pages. */
export function forecastLink(key: string): { href: string; label: string } | undefined {
  const c = BY_KEY.get(key);
  return c && { href: `/aqi-forecast/${key}`, label: `More on the ${c.name} forecast` };
}

/** How far off the forecast was on each day ahead, first tomorrow. */
export interface ForecastRecord {
  /** Average difference in AQI points */
  error: number[];
  /** The same if you assume that nothing changes */
  unchanged: number[];
  /** % of days in the right category, and at most one category off */
  same: number[];
  near: number[];
  /** Test days behind the figure for tomorrow */
  days: number;
  /** False when the city has too few days of its own and the figures are for all cities */
  own: boolean;
}

export function forecastRecord(key: string): ForecastRecord {
  const own = (check as Record<string, { days: number[]; error: number[]; unchanged: number[]; same: number[]; near: number[] }>)[key];
  if (own) return { ...own, days: own.days[0], own: true };
  const all = FORECAST_CHECK.city;
  return {
    error: all.map((d) => d.error),
    unchanged: all.map((d) => d.unchangedError),
    same: all.map((d) => d.same),
    near: all.map((d) => d.near),
    days: 0,
    own: false,
  };
}
