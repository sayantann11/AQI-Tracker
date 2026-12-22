import React from 'react';
import { dayLabel, INDIA_PM25_24H_LIMIT, weekSentences, type WeekSummary } from '@/lib/aqi/area-insights';

/** Last 7 days of PM2.5 at a place: plain sentences plus one bar per day. */
export function WeekPattern({ name, week }: { name: string; week: WeekSummary }) {
  const maxDay = Math.max(...week.days.map((d) => d.pm25), INDIA_PM25_24H_LIMIT);
  return (
    <section className="rounded-xl border border-white/10 bg-[#0e141f] p-5 space-y-4">
      <h2 className="text-base font-bold text-white">{name} over the last {week.days.length} days</h2>
      <p className="text-sm text-gray-300 leading-relaxed">{weekSentences(name, week).join(' ')}</p>
      <ol className="space-y-1.5" aria-label={`Daily average PM2.5 in ${name}`}>
        {week.days.map((d) => (
          <li key={d.date} className="flex items-center gap-3 text-xs">
            <span className="w-20 shrink-0 text-gray-400">{dayLabel(d.date)}</span>
            <span className="flex-1 h-2.5 rounded bg-white/5 overflow-hidden">
              <span
                className={`block h-full rounded ${d.pm25 > INDIA_PM25_24H_LIMIT ? 'bg-orange-400' : 'bg-emerald-400'}`}
                style={{ width: `${Math.max(2, Math.round((d.pm25 / maxDay) * 100))}%` }}
              />
            </span>
            <span className="w-20 shrink-0 text-right font-mono text-gray-300">{d.pm25} µg/m³</span>
          </li>
        ))}
      </ol>
      <p className="text-xs text-gray-500">
        Daily averages of hourly PM2.5 at {name}&apos;s coordinates from the Copernicus CAMS model (via Open-Meteo). Models can
        read lower than ground stations in heavy smog, so use this for the pattern, not exact values. Orange days are above
        India&apos;s 24-hour limit of {INDIA_PM25_24H_LIMIT} µg/m³.
      </p>
    </section>
  );
}
