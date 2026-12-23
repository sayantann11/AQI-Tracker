import React from 'react';
import Link from '@/components/Link';
import type { StationMetadata } from '@/lib/fixtures/delhi-stations';
import { INDIA_PM25_24H_LIMIT } from '@/lib/aqi/area-insights';
import { CITY_ROUTE } from '@/lib/localities';
import { stationSearchName } from '@/lib/station-label';
import { stationYear, winterHoursSentence, yearSentences } from '@/lib/station-year';
import { monthName, yearFor } from '@/lib/year-in-air';
import { HoursChart } from './HoursChart';

const MONTH_PX = 120;

/** A monitor's 2026: month by month, and the hours of a winter day. */
export function StationYear({ station }: { station: StationMetadata }) {
  const y = stationYear(station.id);
  if (!y) return null;
  const name = stationSearchName(station);
  const city = yearFor(CITY_ROUTE[station.city]);
  const top = Math.max(...y.months.map((m) => m ?? 0), INDIA_PM25_24H_LIMIT);
  // A new monitor's chart starts with its first full month
  const months = y.months.map((pm25, i) => ({ pm25, i })).slice(y.months.findIndex((m) => m !== null));
  const hours = winterHoursSentence(name, y);

  return (
    <section aria-labelledby="year" className="rounded-xl border border-white/10 bg-[#0e141f] p-5 sm:p-6 space-y-8">
      <div className="grid lg:grid-cols-2 gap-x-12 gap-y-8">
        <div className="min-w-0 space-y-5">
          <h2 id="year" className="text-base font-bold text-white">{name} air quality in 2026</h2>
          <p className="text-sm text-gray-300 leading-relaxed">{yearSentences(name, y).join(' ')}</p>
          <figure className="space-y-3">
            <figcaption className="text-xs text-gray-400">
              Average PM2.5 each month, µg/m³. The dashed line is India&apos;s daily limit of {INDIA_PM25_24H_LIMIT}.
            </figcaption>
            <div className="relative pr-6 sm:pr-14">
              <ol className="flex">
                {months.map(({ pm25, i }) => (
                  <li key={i} className="flex-1 min-w-0 flex flex-col items-center justify-end">
                    <span className="relative z-10 mb-1 bg-[#0e141f] sm:px-0.5 text-[11px] sm:text-xs text-gray-200 tabular-nums">
                      {pm25 ?? <span className="text-gray-400" title="Too few readings">–</span>}
                    </span>
                    <span
                      aria-hidden="true"
                      className={`w-3.5 sm:w-5 rounded-t ${(pm25 ?? 0) > INDIA_PM25_24H_LIMIT ? 'bg-orange-400' : 'bg-emerald-400'}`}
                      style={{ height: Math.round(((pm25 ?? 0) / top) * MONTH_PX) }}
                    />
                    <span className="w-full border-t border-white/20 pt-1.5 text-center text-[11px] sm:text-xs text-gray-400">
                      <span className="sr-only">{monthName(i)}</span>
                      <span aria-hidden="true" className="sm:hidden">{monthName(i)[0]}</span>
                      <span aria-hidden="true" className="hidden sm:inline">{monthName(i).slice(0, 3)}</span>
                    </span>
                  </li>
                ))}
              </ol>
              <div
                aria-hidden="true"
                className="absolute inset-x-0 bottom-6 flex items-center pointer-events-none"
                style={{ marginBottom: Math.round((INDIA_PM25_24H_LIMIT / top) * MONTH_PX) }}
              >
                <span className="flex-1 border-t-[1.5px] border-dashed border-gray-300/70" />
                <span className="w-6 sm:w-14 pl-1.5 sm:pl-2 -my-3 text-[11px] leading-tight text-gray-300">
                  <span className="hidden sm:inline">Limit </span>{INDIA_PM25_24H_LIMIT}
                </span>
              </div>
            </div>
          </figure>
        </div>

        {y.winterHours && (
          <div className="min-w-0 space-y-5">
            <h2 className="text-base font-bold text-white">What time is the AQI lowest in {name}?</h2>
            <p className="text-sm text-gray-300 leading-relaxed">
              {hours}{' '}
              <Link href="/what-time-is-aqi-lowest" className="text-emerald-400 hover:underline">Why the time of day matters</Link>
            </p>
            <HoursChart hours={y.winterHours} caption="Average winter PM2.5 by hour, µg/m³." />
          </div>
        )}
      </div>

      <p className="text-xs text-gray-400 leading-relaxed max-w-3xl">
        Source: CPCB network readings from this monitor, via the{' '}
        <a href="https://openaq.org" target="_blank" rel="noopener noreferrer" className="text-emerald-400 hover:underline">OpenAQ</a>{' '}
        archive. Some days are missing{y.months[0] !== null && ', including 11 to 20 January'}.{' '}
        {city && (
          <Link href={`/year-in-air-2026/${city.key}`} className="text-emerald-400 hover:underline">
            See the whole year for {city.name}
          </Link>
        )}
      </p>
    </section>
  );
}
