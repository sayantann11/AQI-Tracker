import 'server-only';
import { cache } from 'react';
import { unstable_cache } from 'next/cache';
import type { StationMeasurement } from '@/types/aqi';
import { FORECAST_DAYS, buildOutlook, forecastDays, istHour, utcHourOf, type ForecastDay, type Outlook, type PlaceModels, type ReadingNow } from '../aqi/ten-day';
import { isActive } from '../aqi/board';
import { gridCell, readCams } from '../providers/cams';
import { ifsCell, readWeather, type WeatherVariable } from '../providers/ecmwf';
import { FORECAST_CITIES } from '../forecast-cities';
import { CITY_CENTERS, findStation } from '../places';
import { OTHER_CITY_BY_KEY } from '../fixtures/other-cities';
import { getCityBoard, getOtherStations } from './cities';
import { getLatestData } from './live';

const HOUR_MS = 3600_000;

interface Point {
  lat: number;
  lng: number;
}

interface StoredModels {
  readAt: number;
  /** In the order of the points asked for */
  places: PlaceModels[];
}

/** Reads the models for some places: the last 24 hours, the forecast, and a day more in case the copy is used tomorrow. */
async function readModels(points: Point[]): Promise<StoredModels> {
  const readAt = Date.now();
  const t = istHour(readAt);
  const from = utcHourOf(t - 24);
  const to = utcHourOf((Math.floor(t / 24) + FORECAST_DAYS + 2) * 24);
  const timeout = points.length > 1 ? 25_000 : 10_000;
  const weather = (v: WeatherVariable) => readWeather(v, points.map((p) => ifsCell(p.lat, p.lng)), from, to, timeout);
  const smoke = (v: 'pm2_5' | 'pm10') => readCams(v, points.map((p) => gridCell(p.lat, p.lng)), from, to, timeout).catch(() => null);
  const [boundaryLayer, windU, windV, rain, temperature, pm25, pm10] = await Promise.all([
    weather('boundary_layer_height'),
    weather('wind_u_component_10m'),
    weather('wind_v_component_10m'),
    weather('precipitation'),
    weather('temperature_2m'),
    smoke('pm2_5'),
    smoke('pm10'),
  ]);
  return {
    readAt,
    places: points.map((_, i) => ({
      boundaryLayer: boundaryLayer[i],
      windU: windU[i],
      windV: windV[i],
      rain: rain[i],
      temperature: temperature[i],
      pm25: pm25?.[i] ?? null,
      pm10: pm10?.[i] ?? null,
    })),
  };
}

/** The weather model runs four times a day and the smoke model twice. */
const REFRESH_S = 4 * 3600;
/** Next hands out an old copy at once and refreshes it behind the scenes. After a quiet night the copy can be too old to use. */
const TOO_OLD_MS = 18 * HOUR_MS;

/** The big cities share one read, so that their pages and all their monitors' pages have it ready. */
const readBig = () => readModels(FORECAST_CITIES);
const storedBig = unstable_cache(readBig, ['ten-day-big-v1'], { revalidate: REFRESH_S });
const bigModels = cache(async (): Promise<StoredModels> => {
  const copy = await storedBig();
  return Date.now() - copy.readAt < TOO_OLD_MS ? copy : readBig();
});

/** Any other place is read when someone opens its page, once in each quarter of the day. */
const SLOT_MS = 6 * HOUR_MS;
const storedOne = unstable_cache((lat: number, lng: number, _slot: number) => readModels([{ lat, lng }]), ['ten-day-one-v2'], { revalidate: SLOT_MS / 1000 });

const outlookAt = cache(async (lat: number, lng: number): Promise<Outlook | null> => {
  const big = FORECAST_CITIES.findIndex((c) => c.lat === lat && c.lng === lng);
  const now = Date.now();
  try {
    const models = big >= 0 ? (await bigModels()).places[big] : (await storedOne(lat, lng, Math.floor(now / SLOT_MS))).places[0];
    const outlook = buildOutlook(models, lat, lng, now);
    return outlook.days.length > 0 ? outlook : null;
  } catch {
    return null;
  }
});

export interface TenDay {
  /** AQI now, averaged over the monitors that report */
  now: number;
  stations: number;
  windNow: number;
  days: ForecastDay[];
}

const PARTICLES = ['pm25', 'pm10'];

function readingOf(s: StationMeasurement): ReadingNow {
  const gases = Object.values(s.pollutants).filter((p) => !PARTICLES.includes(p.id) && p.isAvailable && p.subIndex != null);
  return {
    pm25: s.pollutants.pm25?.value ?? null,
    pm10: s.pollutants.pm10?.value ?? null,
    gases: gases.length > 0 ? Math.max(...gases.map((p) => p.subIndex!)) : null,
  };
}

function tenDay(active: StationMeasurement[], outlook: Outlook): TenDay | null {
  const days = forecastDays(outlook, active.map(readingOf), active.length >= 3 ? 'city' : 'station');
  if (days.length === 0) return null;
  const now = Math.round(active.reduce((sum, s) => sum + s.aqi!, 0) / active.length);
  return { now, stations: active.length, windNow: Math.round(outlook.windNow), days };
}

/** Where a city's weather is read. Every monitor in the city shares it. */
function cityPoint(key: string): Point | null {
  const ncr = CITY_CENTERS[key];
  if (ncr) return ncr;
  const other = OTHER_CITY_BY_KEY[key];
  return other ? { lat: other.latitude, lng: other.longitude } : null;
}

const cityStations = cache(async (key: string): Promise<StationMeasurement[]> => {
  const ncr = CITY_CENTERS[key];
  if (ncr) return ((await getLatestData())?.stations ?? []).filter((s) => s.city.toLowerCase() === ncr.name.toLowerCase());
  const other = OTHER_CITY_BY_KEY[key];
  return other ? ((await getCityBoard(other))?.stations ?? []) : [];
});

/** AQI in a city for the next 10 days, or null when its monitors or the weather model can't be read. */
export async function cityTenDay(key: string): Promise<TenDay | null> {
  const point = cityPoint(key);
  if (!point) return null;
  const [stations, outlook] = await Promise.all([cityStations(key), outlookAt(point.lat, point.lng)]);
  const active = stations.filter(isActive);
  return outlook && active.length > 0 ? tenDay(active, outlook) : null;
}

/** The same for each monitor in a city that reports now. */
export async function cityStationsTenDay(key: string): Promise<{ station: StationMeasurement; forecast: TenDay }[]> {
  const point = cityPoint(key);
  if (!point) return [];
  const [stations, outlook] = await Promise.all([cityStations(key), outlookAt(point.lat, point.lng)]);
  if (!outlook) return [];
  return stations.filter(isActive).flatMap((station) => {
    const forecast = tenDay([station], outlook);
    return forecast ? [{ station, forecast }] : [];
  });
}

/** The same for one monitor. */
export async function stationTenDay(id: string): Promise<TenDay | null> {
  const known = findStation(id);
  const stations = known ? ((await getLatestData())?.stations ?? []) : await getOtherStations();
  const station = stations.find((s) => s.id === id);
  if (!station || !isActive(station)) return null;
  const point = (known && cityPoint(known.city.toLowerCase().replace(/ /g, '-'))) ?? { lat: station.latitude, lng: station.longitude };
  const outlook = await outlookAt(point.lat, point.lng);
  return outlook && tenDay([station], outlook);
}
