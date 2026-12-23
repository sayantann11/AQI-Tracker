import { NextRequest, NextResponse } from 'next/server';
import { getSnapshotForTarget } from '@/lib/server/live';
import { REFRESH_AFTER_MS } from '@/lib/aqi/freshness';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

/** The newest reading for a share target; the browser asks for it when the page came with an older copy. */
export async function GET(req: NextRequest) {
  const k = req.nextUrl.searchParams.get('k') ?? '';
  const id = req.nextUrl.searchParams.get('id') ?? '';
  const snapshot = await getSnapshotForTarget(k, id, REFRESH_AFTER_MS);
  if (!snapshot) return NextResponse.json({ snapshot: null }, { status: 404 });
  return NextResponse.json({ snapshot }, { headers: { 'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=300' } });
}
