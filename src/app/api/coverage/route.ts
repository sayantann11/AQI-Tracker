import { NextResponse } from 'next/server';
import { getOtherStations } from '@/lib/server/cities';
import { isActive } from '@/lib/aqi/board';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

/** Diagnostics: what the national feed covers right now, by city. Public data only. */
export async function GET() {
  const stations = await getOtherStations();
  const cities = new Map<string, { city: string; state: string; lat: number; lng: number; stations: string[] }>();
  for (const s of stations) {
    const key = `${s.city}|${s.state}`;
    const c = cities.get(key) ?? { city: s.city, state: s.state, lat: s.latitude, lng: s.longitude, stations: [] };
    c.stations.push(`${s.name}=${s.aqi ?? '-'}${s.dataQualityStatus === 'insufficient_data' ? '?' : ''}${isActive(s) ? '' : '!'}`);
    cities.set(key, c);
  }
  const times = stations.map((s) => Date.parse(s.lastUpdated)).filter((t) => t > 0);
  return NextResponse.json(
    {
      generatedAt: new Date().toISOString(),
      stations: stations.length,
      active: stations.filter(isActive).length,
      insufficient: stations.filter((s) => s.dataQualityStatus === 'insufficient_data').length,
      newest: times.length ? new Date(Math.max(...times)).toISOString() : null,
      oldest: times.length ? new Date(Math.min(...times)).toISOString() : null,
      cities: [...cities.values()].sort((a, b) => a.state.localeCompare(b.state) || a.city.localeCompare(b.city)),
    },
    { headers: { 'Cache-Control': 'public, s-maxage=300' } }
  );
}
