import { NextResponse, type NextRequest } from 'next/server';
import { DEFAULT_SITE_URL } from '@/lib/site';
import { DELHI_NCR_STATIONS } from '@/lib/fixtures/delhi-stations';
import { stationPath } from '@/lib/localities';
import { homeStationHref } from '@/lib/home-link';

/**
 * The same app also answers on Render (*.onrender.com) and on the production deployment's *.vercel.app
 * names. Every request there is sent to the same path on airscope.online with a permanent redirect, so
 * search engines merge those copies into the real site. Preview deployments stay reachable, and Render's
 * health check stays on the service so Render keeps it running.
 */
export function redirectTarget(
  host: string | null,
  pathname: string,
  search: string,
  isProduction = process.env.VERCEL_ENV === 'production'
): string | null {
  if (!host) return null;
  const h = host.toLowerCase().split(':')[0];
  const isCopy = h.endsWith('.onrender.com') || (isProduction && h.endsWith('.vercel.app'));
  if (!isCopy || pathname === '/api/health') return null;
  return `${DEFAULT_SITE_URL}${pathname}${search}`;
}

/** Links from before December 2026 opened a station as /?station=…; they now lead to the station's own page. */
export function oldStationLink(pathname: string, params: URLSearchParams): string | null {
  const id = pathname === '/' ? params.get('station') : null;
  if (!id) return null;
  const station = DELHI_NCR_STATIONS.find((s) => s.id === id);
  return (station && stationPath(station)) ?? homeStationHref(id);
}

export function middleware(req: NextRequest) {
  const { pathname, search, searchParams } = req.nextUrl;
  const target = redirectTarget(req.headers.get('host'), pathname, search);
  if (target) return NextResponse.redirect(target, 301);
  const station = oldStationLink(pathname, searchParams);
  return station ? NextResponse.redirect(new URL(station, req.url), 301) : NextResponse.next();
}

// Runs before the CDN's cache and counts towards the hosting limits, so only for the addresses it redirects.
export const config = {
  matcher: [
    { source: '/', has: [{ type: 'query', key: 'station' }] },
    { source: '/((?!_next/static|_next/image|favicon.ico).*)', has: [{ type: 'host', value: '(.*)\\.(onrender\\.com|vercel\\.app)' }] },
  ],
};
