import React from 'react';
import type { ForecastDay } from '@/lib/aqi/ten-day';
import { shortDay } from '@/lib/ten-day-text';

const GRID = 'grid grid-cols-[4.5rem_1fr_7rem] sm:grid-cols-[6rem_1fr_9rem] gap-3';

/** One line per day: a bar for the likely range, a dot for the expected AQI. */
export function TenDayChart({ days, caption }: { days: ForecastDay[]; caption: string }) {
  const top = [100, 200, 300, 400, 500].find((t) => t >= Math.max(...days.map((d) => d.high))) ?? 500;
  const at = (aqi: number) => `${(Math.min(aqi, top) / top) * 100}%`;
  const lines = Array.from({ length: top / 100 }, (_, i) => (i + 1) * 100);
  const crowded = lines.length > 3;
  return (
    <figure className="space-y-3">
      <figcaption className="text-xs text-gray-400 leading-relaxed">{caption}</figcaption>
      <ol className="space-y-2.5">
        {days.map((d) => (
          <li key={d.date} className={`group relative ${GRID} items-center text-xs sm:text-sm`}>
            <span className="text-gray-300">{d.ahead === 1 ? 'Tomorrow' : shortDay(d.date)}</span>
            <span aria-hidden="true" className="relative h-5">
              {lines.map((l) => (
                <span key={l} className="absolute inset-y-0 -my-1.5 border-l border-white/10" style={{ left: at(l) }} />
              ))}
              <span
                className="absolute top-1/2 h-1.5 -mt-[3px] rounded-full opacity-40"
                style={{ left: at(d.low), right: `calc(100% - ${at(d.high)})`, backgroundColor: d.category.color }}
              />
              <span
                className="absolute top-1/2 w-3 h-3 -mt-1.5 -ml-1.5 rounded-full ring-2 ring-[#0e141f]"
                style={{ left: at(d.aqi), backgroundColor: d.category.color }}
              />
            </span>
            <span className="text-gray-200">
              <strong className="font-semibold tabular-nums text-white">{d.aqi}</strong> {d.category.label}
              <span className="sr-only">{`, most likely ${d.low} to ${d.high}`}</span>
            </span>
            <span
              aria-hidden="true"
              className="hidden group-hover:block absolute right-0 bottom-full z-20 whitespace-nowrap rounded-md bg-gray-100 px-2 py-1 text-xs font-semibold text-gray-900"
            >
              Most likely {d.low} to {d.high}. Wind {d.wind} km/h{d.rain >= 1 ? `, rain ${Math.round(d.rain)} mm` : ''}
            </span>
          </li>
        ))}
      </ol>
      <div aria-hidden="true" className={`${GRID} text-[11px] text-gray-400`}>
        <span />
        <span className="relative h-4">
          {[0, ...lines].map((l) => (
            <span key={l} className={`absolute -translate-x-1/2 tabular-nums ${crowded && l % 200 !== 0 ? 'hidden sm:inline' : ''}`} style={{ left: at(l) }}>{l}</span>
          ))}
        </span>
        <span />
      </div>
    </figure>
  );
}
