import { NextRequest, NextResponse } from 'next/server';
import { getSnapshotForTarget } from '@/lib/server/live';

export const revalidate = 300;
export const maxDuration = 60;

/** Live snapshot for a share target; used by pages whose build-time data was empty. */
export async function GET(req: NextRequest) {
  const k = req.nextUrl.searchParams.get('k') ?? '';
  const id = req.nextUrl.searchParams.get('id') ?? '';
  const snapshot = await getSnapshotForTarget(k, id);
  if (!snapshot) return NextResponse.json({ snapshot: null }, { status: 404 });
  return NextResponse.json({ snapshot }, { headers: { 'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600' } });
}
