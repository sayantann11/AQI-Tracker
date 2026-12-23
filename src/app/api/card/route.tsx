import { ImageResponse } from 'next/og';
import { getSnapshotForTarget } from '@/lib/server/live';
import { cigarettesPerDay, findBestWindow, formatHour } from '@/lib/aqi/exposure';
import { cacheFor } from '@/lib/server/card-cache';
import { SITE_URL } from '@/lib/site';

// Node runtime: the forecast reader is WebAssembly, which edge functions can't load at run time
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const SNAPSHOT_TIMEOUT_MS = 15000;

/** Card without numbers, used when live data is too slow. Cached for one minute only. */
function fallbackCard(width: number, height: number, og: boolean) {
  const host = SITE_URL.replace(/^https?:\/\//, '');
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center',
          padding: og ? 56 : 80, background: 'linear-gradient(135deg, #0b1118 0%, #111a26 60%, #0b1118 100%)', color: 'white',
          fontFamily: 'sans-serif', gap: 24,
        }}
      >
        <div style={{ display: 'flex', fontSize: og ? 26 : 34, color: '#34d399', letterSpacing: 2 }}>LIVE AIR QUALITY</div>
        <div style={{ display: 'flex', fontSize: og ? 64 : 84, fontWeight: 800 }}>AQI across India, updated hourly</div>
        <div style={{ display: 'flex', fontSize: og ? 28 : 38, color: '#9ca3af' }}>Official CPCB station data | {host}</div>
      </div>
    ),
    { width, height, headers: cacheFor('public, s-maxage=60') }
  );
}

/**
 * GET /api/card?k=station|city|place&id=...&format=square|og
 * Renders the shareable AQI card from live data. Numbers never come from the URL,
 * so nobody can make a fake card with our branding.
 */
export async function GET(request: Request) {
  const p = new URL(request.url).searchParams;
  const kind = p.get('k') || '';
  const id = (p.get('id') || '').slice(0, 80);
  const og = p.get('format') === 'og';
  const width = og ? 1200 : 1080;
  const height = og ? 630 : 1080;

  // Link previews give up after a few seconds. When the CPCB feed is slow,
  // send a plain branded card instead (cached briefly) so link previews never break.
  const s = await Promise.race([
    getSnapshotForTarget(kind, id),
    new Promise<'timeout'>((resolve) => setTimeout(() => resolve('timeout'), SNAPSHOT_TIMEOUT_MS)),
  ]).catch(() => 'timeout' as const);
  if (s === 'timeout') return fallbackCard(width, height, og);
  if (!s) return new Response('Not found', { status: 404 });

  const cig = cigarettesPerDay(s.pm25);
  const win = findBestWindow(s.forecast);
  const cat = s.category;
  const time = new Date(s.updated).toLocaleString('en-IN', {
    hour: 'numeric', minute: '2-digit', day: 'numeric', month: 'short', timeZone: 'Asia/Kolkata',
  });
  const host = SITE_URL.replace(/^https?:\/\//, '');
  const big = og ? 150 : 220;

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
          padding: og ? 56 : 80, background: 'linear-gradient(135deg, #0b1118 0%, #111a26 60%, #0b1118 100%)', color: 'white',
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', fontSize: og ? 26 : 34, color: '#34d399', letterSpacing: 2 }}>LIVE AIR QUALITY</div>
          <div style={{ display: 'flex', fontSize: og ? 52 : 68, fontWeight: 800, marginTop: 8 }}>
            {s.name}{s.name !== s.city ? `, ${s.city}` : ''}
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 32 }}>
          <div style={{ display: 'flex', fontSize: big, fontWeight: 900, lineHeight: 1, color: cat.textColor }}>
            {s.isEstimate ? '~' : ''}{s.aqi}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', marginBottom: 16 }}>
            <div style={{ display: 'flex', fontSize: og ? 40 : 54, fontWeight: 800, color: cat.textColor }}>{cat.label.toUpperCase()}</div>
            <div style={{ display: 'flex', fontSize: og ? 22 : 28, color: '#9ca3af' }}>AQI (India, CPCB scale)</div>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: og ? 'row' : 'column', gap: og ? 40 : 18, fontSize: og ? 28 : 38 }}>
          {cig !== null && (
            <div style={{ display: 'flex' }}>Breathing this air = ~{cig} cigarettes/day</div>
          )}
          {win && (
            <div style={{ display: 'flex' }}>
              Open windows: {formatHour(win.start)} to {formatHour(win.end)}
            </div>
          )}
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: og ? 22 : 28, color: '#9ca3af' }}>
          <div style={{ display: 'flex' }}>
            {s.isEstimate ? 'Estimate' : 'Official station data'} | {time} IST
          </div>
          <div style={{ display: 'flex', color: '#34d399', fontWeight: 700 }}>{host}</div>
        </div>
      </div>
    ),
    {
      width,
      height,
      // Drawing a card is the most expensive thing the server does. Link previews (og) mostly go to crawlers and
      // print the time of the reading, so they keep longer than the card a visitor downloads.
      headers: cacheFor(og ? 'public, s-maxage=3600, stale-while-revalidate=10800' : 'public, s-maxage=300, stale-while-revalidate=300'),
    }
  );
}
