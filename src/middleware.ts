import { NextResponse, type NextRequest } from 'next/server';
import { DEFAULT_SITE_URL } from '@/lib/site';

/**
 * The same app also runs on Render (*.onrender.com). Every request there is sent to the same path on
 * airscope.online with a permanent redirect, so search engines merge the old copy into the real site.
 * Render's health check stays on the service so Render keeps it running.
 */
export function redirectTarget(host: string | null, pathname: string, search: string): string | null {
  if (!host) return null;
  const h = host.toLowerCase().split(':')[0];
  if (!h.endsWith('.onrender.com')) return null;
  if (pathname === '/api/health') return null;
  return `${DEFAULT_SITE_URL}${pathname}${search}`;
}

export function middleware(req: NextRequest) {
  const target = redirectTarget(req.headers.get('host'), req.nextUrl.pathname, req.nextUrl.search);
  return target ? NextResponse.redirect(target, 301) : NextResponse.next();
}

export const config = {
  // Static files are skipped so the site's own assets never run through this.
  matcher: '/((?!_next/static|_next/image|favicon.ico).*)',
};
