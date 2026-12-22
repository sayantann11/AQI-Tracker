import { ImageResponse } from 'next/og';
import { SITE_URL } from '@/lib/site';
import { defaultRival, longDate, monthName, overPercent, pmColor, versusLine, worstMonth, yearFor, YEAR_CITIES, YEAR_META } from '@/lib/year-in-air';

export const runtime = 'edge';

const HOST = SITE_URL.replace(/^https?:\/\//, '');

/** The built-in font has no bold weight, and these cards live on their big numbers. */
const fonts = Promise.all([
  fetch(new URL('../../../assets/fonts/inter-latin-400-normal.woff', import.meta.url)).then((r) => r.arrayBuffer()),
  fetch(new URL('../../../assets/fonts/inter-latin-800-normal.woff', import.meta.url)).then((r) => r.arrayBuffer()),
]);

/** One month drawn as a cigarette: the more PM2.5, the longer it is. */
function Cigarette({ pm25, max, height, width, label, size }: { pm25: number; max: number; height: number; width: number; label: string; size: number }) {
  const body = Math.max(14, Math.round((pm25 / max) * height));
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-end' }}>
      <div style={{ display: 'flex', fontSize: size, color: '#e7e5e4', marginBottom: 6 }}>{pm25}</div>
      <div style={{ display: 'flex', width, height: Math.round(width * 0.45), background: pmColor(pm25), borderRadius: '6px 6px 0 0' }} />
      <div style={{ display: 'flex', width, height: body, background: '#f5f5f4' }} />
      <div style={{ display: 'flex', width, height: Math.round(width * 1.1), background: '#c98f52', borderRadius: '0 0 6px 6px' }} />
      <div style={{ display: 'flex', fontSize: size, color: '#a8a29e', marginTop: 8 }}>{label}</div>
    </div>
  );
}

/**
 * GET /api/year-card?city=pune&vs=delhi&format=story|og
 * Every number comes from our own data file, never from the URL.
 */
export async function GET(request: Request) {
  const p = new URL(request.url).searchParams;
  const og = p.get('format') !== 'story';
  const width = og ? 1200 : 1080;
  const height = og ? 630 : 1920;
  const [regular, bold] = await fonts;
  const size = {
    width,
    height,
    fonts: [
      { name: 'Inter', data: regular, weight: 400 as const },
      { name: 'Inter', data: bold, weight: 800 as const },
    ],
  };
  const headers = { 'Cache-Control': 'public, max-age=3600, s-maxage=86400' };
  const base = {
    width: '100%', height: '100%', display: 'flex', flexDirection: 'column' as const, justifyContent: 'space-between' as const,
    background: 'linear-gradient(180deg, #1c1410 0%, #0c0a09 70%)', color: 'white', fontFamily: 'Inter',
  };

  const key = p.get('city') || '';
  if (!key) {
    const top = YEAR_CITIES[0];
    return new ImageResponse(
      (
        <div style={{ ...base, padding: 64 }}>
          <div style={{ display: 'flex', fontSize: 30, color: '#fdba74' }}>Year in Air 2026</div>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', fontSize: 84, fontWeight: 800, lineHeight: 1.05 }}>How many cigarettes did your city breathe?</div>
            <div style={{ display: 'flex', fontSize: 34, color: '#d6d3d1', marginTop: 24 }}>
              {top.name}: about {top.cigarettes.toLocaleString('en-IN')}. Find yours among {YEAR_CITIES.length} Indian cities.
            </div>
          </div>
          <div style={{ display: 'flex', fontSize: 28, color: '#fdba74' }}>{HOST}/year-in-air-2026</div>
        </div>
      ),
      { ...size, headers }
    );
  }

  const c = yearFor(key);
  if (!c) return new Response('Not found', { status: 404 });
  const asked = yearFor(p.get('vs') || '');
  const rival = asked && asked.key !== c.key ? asked : defaultRival(c.key);
  const max = Math.max(...c.months);
  const cigs = c.cigarettes.toLocaleString('en-IN');
  const nameSize = (large: number) => (c.name.length > 16 ? Math.round(large * 0.62) : c.name.length > 11 ? Math.round(large * 0.8) : large);

  if (og) {
    return new ImageResponse(
      (
        <div style={{ ...base, padding: '48px 56px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 28 }}>
            <div style={{ display: 'flex', color: '#fdba74' }}>Year in Air 2026</div>
            <div style={{ display: 'flex', color: '#a8a29e' }}>{HOST}</div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
            <div style={{ display: 'flex', flexDirection: 'column', maxWidth: 560 }}>
              <div style={{ display: 'flex', fontSize: nameSize(76), fontWeight: 800 }}>{c.name}</div>
              <div style={{ display: 'flex', fontSize: 150, fontWeight: 800, lineHeight: 1, color: '#fdba74' }}>{cigs}</div>
              <div style={{ display: 'flex', fontSize: 34, color: '#e7e5e4', marginTop: 8 }}>cigarettes&apos; worth of air this year</div>
            </div>
            <div style={{ display: 'flex', gap: 10, alignItems: 'flex-end' }}>
              {c.months.map((m, i) => (
                <Cigarette key={i} pm25={m} max={max} height={250} width={30} size={18} label={monthName(i)[0]} />
              ))}
            </div>
          </div>
          <div style={{ display: 'flex', fontSize: 24, color: '#a8a29e' }}>
            From official CPCB station readings. 1 cigarette = 22 µg/m³ of PM2.5 for a day, a rough guide.
          </div>
        </div>
      ),
      { ...size, headers }
    );
  }

  const fact = (big: string, small: string) => (
    <div style={{ display: 'flex', flexDirection: 'column', width: 440 }}>
      <div style={{ display: 'flex', fontSize: 58, fontWeight: 800 }}>{big}</div>
      <div style={{ display: 'flex', fontSize: 31, color: '#d6d3d1', marginTop: 4 }}>{small}</div>
    </div>
  );
  return new ImageResponse(
    (
      <div style={{ ...base, padding: '120px 80px' }}>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', fontSize: 40, color: '#fdba74' }}>My year in air, 2026</div>
          <div style={{ display: 'flex', fontSize: nameSize(130), fontWeight: 800, lineHeight: 1.1 }}>{c.name}</div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', fontSize: 40, color: '#e7e5e4' }}>Breathing here was like smoking</div>
          <div style={{ display: 'flex', fontSize: 280, fontWeight: 800, lineHeight: 1, letterSpacing: -14, marginLeft: -12, color: '#fdba74' }}>{cigs}</div>
          <div style={{ display: 'flex', fontSize: 52, fontWeight: 800 }}>cigarettes</div>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
          {c.months.map((m, i) => (
            <Cigarette key={i} pm25={m} max={max} height={270} width={46} size={26} label={monthName(i)[0]} />
          ))}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 40 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            {fact(longDate(c.worst[0]), `worst day, PM2.5 of ${c.worst[1]}`)}
            {fact(`${overPercent(c)}% of days`, "over India's daily limit")}
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            {fact(monthName(worstMonth(c)), 'dirtiest month')}
            {fact(`#${c.rank} of ${YEAR_CITIES.length}`, 'most polluted city')}
          </div>
          <div style={{ display: 'flex', fontSize: 38, color: '#fed7aa' }}>{versusLine(c, rival)}</div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', fontSize: 42, fontWeight: 800 }}>Check your city: {HOST}</div>
          <div style={{ display: 'flex', fontSize: 24, color: '#a8a29e', marginTop: 10 }}>
            Official CPCB station readings, 1 January to {longDate(YEAR_META.end)}. Cigarette comparison is approximate (Berkeley Earth).
          </div>
        </div>
      </div>
    ),
    { ...size, headers }
  );
}
