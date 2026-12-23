import { NextRequest, NextResponse } from 'next/server';
import { AQIDataManager } from '@/lib/providers/manager';
import { getLatestData } from '@/lib/server/live';
import { REFRESH_AFTER_MS } from '@/lib/aqi/freshness';

export const dynamic = 'force-dynamic';
/** CPCB can be slow; allow retries to finish on Vercel. */
export const maxDuration = 60;

const CACHE = 'public, s-maxage=300, stale-while-revalidate=300';
/** The refresh button: at most one read of the feed a minute, however often it is pressed. */
const FRESH_MAX_AGE_MS = 60_000;

export async function GET(request: NextRequest) {
  try {
    const url = new URL(request.url);
    const allowDev = url.searchParams.get('dev') === 'true';
    const fresh = url.searchParams.get('fresh') === 'true';
    const city = url.searchParams.get('city');

    const data = allowDev
      ? await new AQIDataManager().getLatestAQI(true)
      : await getLatestData(fresh ? FRESH_MAX_AGE_MS : REFRESH_AFTER_MS);
    if (!data) {
      return NextResponse.json(
        { success: false, error: 'UPSTREAM_UNAVAILABLE', timestamp: new Date().toISOString() },
        { status: 503, headers: { 'Cache-Control': 'no-store' } }
      );
    }
    const body = city
      ? { ...data, stations: data.stations.filter((s) => s.city.toLowerCase() === city.toLowerCase()) }
      : data;

    return NextResponse.json(body, { headers: { 'Cache-Control': fresh ? 'no-store' : CACHE } });
  } catch (error: any) {
    console.error('API /api/aqi error:', error);
    return NextResponse.json(
      { success: false, error: 'INTERNAL_ERROR', timestamp: new Date().toISOString() },
      { status: 500, headers: { 'Cache-Control': 'no-store' } }
    );
  }
}
