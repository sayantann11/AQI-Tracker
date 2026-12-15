import type { StationMeasurement } from '@/types/aqi';
import { isActive } from './board';
import { cigarettesPerDay } from './exposure';
import { parseStationName } from '../utils/station-names';

/**
 * Live "most polluted areas" ranking. Stations are ranked by measured PM2.5, the pollutant that drives
 * Delhi's winter AQI. Only stations in the cities the page names are ranked (so Meerut, Sonipat and other
 * outer towns don't appear). Estimates, stale stations and stations with no PM2.5 reading are left out, so a
 * station whose AQI is set by a gas reading can't top or bottom the list.
 */
export interface RankedStation {
  id: string;
  name: string;
  city: string;
  pm25: number;
  aqi: number;
  categoryLabel: string;
  cigarettes: number;
  lastUpdated: string;
}

export interface CityAverage {
  city: string;
  avgPm25: number;
  stations: number;
  cigarettes: number;
}

/** Cities shown in the city table, in the order people think of them. */
export const RANKING_CITIES = ['Delhi', 'Gurugram', 'Noida', 'Ghaziabad', 'Faridabad', 'Greater Noida'] as const;

/**
 * Short display name: drops the operating agency ("Nathu Colony, Ballabgarh - HSPCB" -> "Nathu Colony") and a
 * trailing ", <city>" that the page already adds ("Sector-62, Noida" in Noida -> "Sector-62").
 */
export function displayStationName(raw: string, city: string): string {
  const { name } = parseStationName(raw);
  const suffix = `, ${city}`.toLowerCase();
  if (city && name.toLowerCase().endsWith(suffix)) return name.slice(0, name.length - suffix.length).trim() || name;
  return name;
}

export function rankStations(stations: StationMeasurement[], cities: readonly string[] = RANKING_CITIES): RankedStation[] {
  const out: RankedStation[] = [];
  for (const s of stations) {
    const pm = s.pollutants?.pm25;
    if (!cities.includes(s.city)) continue;
    if (!isActive(s) || !pm || !pm.isAvailable || typeof pm.value !== 'number' || !Number.isFinite(pm.value) || pm.value <= 0) continue;
    out.push({
      id: s.id,
      name: displayStationName(s.name, s.city),
      city: s.city,
      pm25: Math.round(pm.value),
      aqi: s.aqi as number,
      categoryLabel: s.category?.label ?? '',
      cigarettes: cigarettesPerDay(pm.value) ?? 0,
      lastUpdated: s.lastUpdated,
    });
  }
  return out.sort((a, b) => b.pm25 - a.pm25 || b.aqi - a.aqi || a.name.localeCompare(b.name));
}

export function cityAverages(ranked: RankedStation[], cities: readonly string[] = RANKING_CITIES): CityAverage[] {
  const res: CityAverage[] = [];
  for (const city of cities) {
    const v = ranked.filter((r) => r.city === city);
    if (v.length === 0) continue;
    const avg = v.reduce((a, r) => a + r.pm25, 0) / v.length;
    res.push({ city, avgPm25: Math.round(avg), stations: v.length, cigarettes: cigarettesPerDay(avg) ?? 0 });
  }
  return res.sort((a, b) => b.avgPm25 - a.avgPm25);
}

/** Newest reading time among ranked stations (ISO), or null. */
export function newestReading(ranked: RankedStation[]): string | null {
  let best: number | null = null;
  for (const r of ranked) {
    const t = Date.parse(r.lastUpdated);
    if (Number.isFinite(t) && (best === null || t > best)) best = t;
  }
  return best === null ? null : new Date(best).toISOString();
}
