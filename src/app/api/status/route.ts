import { NextResponse } from 'next/server';
import { AQIDataManager } from '@/lib/providers/manager';
import { getLatestData } from '@/lib/server/live';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

/** Diagnostics: which providers are configured/working and how many stations each returned. No secrets. */
export async function GET() {
  const data = await getLatestData();
  const stations = data?.stations ?? [];
  const measured = stations.filter((s) => s.aqi !== null && !s.isEstimate);
  return NextResponse.json(
    {
      /** When the feed was read; pages use this copy */
      readAt: data?.timestamp ?? null,
      configured: new AQIDataManager().getProviderStatus(),
      sources: data?.sources ?? [],
      complete: data?.complete ?? false,
      totalStations: stations.length,
      measuredStations: measured.length,
      freshStations: measured.filter((s) => s.freshnessStatus === 'fresh').length,
      estimatedStations: stations.filter((s) => s.isEstimate).length,
      offlineStations: stations.filter((s) => s.aqi === null).length,
      error: data ? data.error ?? null : 'UPSTREAM_UNAVAILABLE',
    },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}
