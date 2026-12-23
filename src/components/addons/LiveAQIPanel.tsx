import React from 'react';
import Link from '@/components/Link';
import type { AQISnapshot } from '@/lib/server/live';
import { activityAdvice, cigarettesPerDay, findBestWindow, formatHour, whoMultiple, type Light } from '@/lib/aqi/exposure';
import { ShareCardButtons } from './ShareCardButtons';

const LIGHT_STYLE: Record<Light, { dot: string; ring: string; label: string }> = {
  green: { dot: 'bg-emerald-400', ring: 'border-emerald-500/30 bg-emerald-500/5', label: 'OK' },
  yellow: { dot: 'bg-amber-400', ring: 'border-amber-500/30 bg-amber-500/5', label: 'Caution' },
  red: { dot: 'bg-red-500', ring: 'border-red-500/30 bg-red-500/5', label: 'Avoid' },
};

interface Props {
  snapshot: AQISnapshot;
  /** Query string for /api/card, built with shareQuery() */
  cardQuery: string;
  /** Absolute URL of this page, used in share text */
  pageUrl: string;
  title?: string;
}

/**
 * Server-rendered live AQI block: the number is in the HTML (good for Google and link previews),
 * plus cigarette meter, activity traffic light, best hour to open windows and share buttons.
 */
export function LiveAQIPanel({ snapshot: s, cardQuery, pageUrl, title }: Props) {
  const cig = cigarettesPerDay(s.pm25);
  const who = whoMultiple(s.pm25);
  const advice = activityAdvice(s.category.id);
  const bestWin = findBestWindow(s.forecast);
  const time = new Date(s.updated).toLocaleString('en-IN', {
    hour: 'numeric', minute: '2-digit', day: 'numeric', month: 'short', timeZone: 'Asia/Kolkata',
  });
  const cat = s.category;

  const shareText =
    `${s.name} air right now: AQI ${s.isEstimate ? '≈' : ''}${s.aqi} (${cat.label})` +
    (cig !== null ? ` · ≈${cig} cigarettes/day` : '') +
    (bestWin ? ` · Best time to open windows: ${formatHour(bestWin.start)} to ${formatHour(bestWin.end)}` : '') +
    `\nLive updates: ${pageUrl}`;

  return (
    <section aria-label="Live air quality" className="rounded-2xl border border-white/10 bg-[#0e141f] p-5 sm:p-6 space-y-6">
      {/* Number */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="text-[11px] font-mono uppercase tracking-wider text-emerald-400">{title || `${s.name} AQI right now`}</p>
          <div className="flex items-baseline gap-3">
            <span className="text-5xl sm:text-6xl font-extrabold font-mono text-white">
              {s.isEstimate ? '≈' : ''}
              {s.aqi}
            </span>
            <span
              className="px-2.5 py-1 rounded-md text-xs font-mono font-bold uppercase border"
              style={{ backgroundColor: cat.bgColor, color: cat.textColor, borderColor: cat.borderColor }}
            >
              {cat.label}
            </span>
          </div>
          <p className="text-xs text-gray-400">
            Indian NAQI (CPCB scale) · {s.basis} · updated <span suppressHydrationWarning>{time}</span> IST · Source: CPCB
          </p>
        </div>
        <ShareCardButtons cardQuery={cardQuery} shareText={shareText} fileName={`airscope-${s.name}`} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Cigarette meter */}
        <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4 space-y-2">
          <h2 className="text-sm font-bold text-white">Cigarette meter</h2>
          {cig !== null ? (
            <>
              <p className="text-3xl font-extrabold font-mono text-white">
                ≈{cig}
                <span className="block text-xs font-sans font-medium text-gray-400">cigarettes a day</span>
              </p>
              <div className="flex flex-wrap gap-0.5" aria-hidden="true">
                {Array.from({ length: Math.min(Math.round(cig), 30) }).map((_, i) => (
                  <span key={i} className="inline-block w-1.5 h-4 rounded-sm bg-gradient-to-t from-gray-300 to-orange-400" />
                ))}
              </div>
              <p className="text-[11px] text-gray-400 leading-relaxed">
                If today&apos;s PM2.5 ({Math.round(s.pm25!)} µg/m³) lasted 24 hours. Rough comparison using the Berkeley Earth rule of
                22 µg/m³ ≈ 1 cigarette.
                {who !== null && who >= 1.5 ? ` That is about ${who}× the WHO daily limit.` : ''}
              </p>
            </>
          ) : (
            <p className="text-xs text-gray-400">PM2.5 is not reported here right now.</p>
          )}
        </div>

        {/* Traffic light */}
        <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4 space-y-2">
          <h2 className="text-sm font-bold text-white">Is it safe outside?</h2>
          <ul className="space-y-2">
            {advice.map((a) => (
              <li key={a.id} className={`flex items-start gap-2.5 rounded-lg border px-3 py-2 ${LIGHT_STYLE[a.light].ring}`}>
                <span className={`mt-1 inline-block w-2.5 h-2.5 rounded-full shrink-0 ${LIGHT_STYLE[a.light].dot}`} />
                <span className="text-xs">
                  <span className="font-semibold text-white">{a.label}:</span>{' '}
                  <span className="text-gray-300">{a.note}</span>
                </span>
              </li>
            ))}
          </ul>
          <p className="text-[10px] text-gray-500">
            General guidance from CPCB health categories, not medical advice. <Link href="/disclaimer" className="underline">Disclaimer</Link>
          </p>
        </div>

        {/* Best window */}
        <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4 space-y-2">
          <h2 className="text-sm font-bold text-white">Best time to open windows</h2>
          {bestWin ? (
            <>
              <p className="text-3xl font-extrabold font-mono text-white">
                {formatHour(bestWin.start)} – {formatHour(bestWin.end)}
              </p>
              <p className="text-[11px] text-gray-400 leading-relaxed">
                The cleanest 2 hours between 6 AM and 10 PM in the next 24 hours
                {bestWin.improvementPct >= 10 ? `, about ${bestWin.improvementPct}% lower PM2.5 than the worst hours` : ''}. Based on
                the Copernicus CAMS hourly forecast, which is a model, so use it to compare hours rather than as an exact reading.
              </p>
              {s.category.id !== 'good' && s.category.id !== 'satisfactory' && (
                <p className="text-[11px] text-amber-300">Even then, keep airing short (10 to 20 minutes).</p>
              )}
            </>
          ) : (
            <p className="text-xs text-gray-400">Hourly forecast unavailable right now.</p>
          )}
        </div>
      </div>
    </section>
  );
}
