import { ImageResponse } from 'next/og';
import { getIndiaRanking } from '@/lib/server/cities';
import { cardFonts } from '@/lib/server/card-fonts';
import { cacheFor } from '@/lib/server/card-cache';
import { SITE_URL } from '@/lib/site';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

const TIMEOUT_MS = 15000;

/** GET /api/ranking-card : link preview with the five most polluted Indian cities right now. */
export async function GET() {
  const rows = await Promise.race([
    getIndiaRanking(),
    new Promise<never[]>((resolve) => setTimeout(() => resolve([]), TIMEOUT_MS)),
  ]).catch(() => []);
  const top = rows.slice(0, 5);
  const day = new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', timeZone: 'Asia/Kolkata' });
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: 56,
          background: 'linear-gradient(135deg, #0b1118 0%, #111a26 60%, #0b1118 100%)', color: 'white', fontFamily: 'Inter',
        }}
      >
        <div style={{ display: 'flex', fontSize: 50, fontWeight: 800 }}>
          {top.length ? `India's most polluted cities, ${day}` : "India's most polluted cities, live"}
        </div>
        {top.length ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {top.map((r, i) => (
              <div key={r.key} style={{ display: 'flex', alignItems: 'center', fontSize: 42 }}>
                <div style={{ display: 'flex', width: 60, color: '#9ca3af' }}>{i + 1}</div>
                <div style={{ display: 'flex', flex: 1, fontWeight: 800 }}>{r.name}</div>
                <div style={{ display: 'flex', fontWeight: 800, color: r.color }}>{r.aqi}</div>
              </div>
            ))}
          </div>
        ) : (
          <div style={{ display: 'flex', fontSize: 36, color: '#d1d5db' }}>Every city with an official CPCB station, updated hourly</div>
        )}
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 24, color: '#9ca3af' }}>
          <div style={{ display: 'flex' }}>AQI from official CPCB stations{rows.length ? `, ${rows.length} cities` : ''}</div>
          <div style={{ display: 'flex', color: '#34d399', fontWeight: 800 }}>{SITE_URL.replace(/^https?:\/\//, '')}</div>
        </div>
      </div>
    ),
    { width: 1200, height: 630, fonts: await cardFonts(), headers: cacheFor(`public, s-maxage=${top.length ? 600 : 60}`) }
  );
}
