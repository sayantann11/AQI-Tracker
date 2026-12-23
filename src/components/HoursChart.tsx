import React from 'react';
import { hourLabel } from '@/lib/aqi/area-insights';
import { cleanestHours, dirtiestHour } from '@/lib/station-year';

const HOUR_PX = 88;

/** Average PM2.5 for each hour of the day, with the cleanest three hours in a row picked out in blue. */
export function HoursChart({ hours, caption }: { hours: number[]; caption: string }) {
  const top = Math.max(...hours);
  const clean = cleanestHours(hours);
  const dirty = dirtiestHour(hours);
  const isClean = (h: number) => h >= clean.from && h < clean.to;
  return (
    <figure className="space-y-3">
      <figcaption className="text-xs text-gray-400">{caption} Blue marks the cleanest three hours.</figcaption>
      <ol className="flex items-end" style={{ height: HOUR_PX + 20 }}>
        {hours.map((v, h) => (
          <li key={h} className="group relative flex-1 min-w-0 h-full flex flex-col items-center justify-end">
            <span className="sr-only">{`${hourLabel(h)}: ${v}`}</span>
            {(h === dirty || h === clean.from + 1) && (
              <span aria-hidden="true" className="text-[11px] text-gray-200 tabular-nums mb-1 group-hover:invisible">{v}</span>
            )}
            <span
              aria-hidden="true"
              className={`w-2 sm:w-4 rounded-t ${isClean(h) ? 'bg-sky-300' : 'bg-slate-500 group-hover:bg-slate-400'}`}
              style={{ height: Math.round((v / top) * HOUR_PX) }}
            />
            <span
              aria-hidden="true"
              className={`hidden group-hover:block absolute bottom-full z-20 whitespace-nowrap rounded-md bg-gray-100 px-2 py-1 text-xs font-semibold text-gray-900 ${h > 17 ? 'right-0' : 'left-0'}`}
            >
              {hourLabel(h)}: {v} µg/m³
            </span>
          </li>
        ))}
      </ol>
      <div aria-hidden="true" className="flex border-t border-white/20 pt-1.5 !mt-0 text-[11px] sm:text-xs text-gray-400">
        {[0, 6, 12, 18].map((h) => <span key={h} className="flex-1">{hourLabel(h)}</span>)}
      </div>
    </figure>
  );
}
