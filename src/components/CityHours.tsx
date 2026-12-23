import React from 'react';
import Link from '@/components/Link';
import { cityHours, cityHoursSentences, HOURS_META } from '@/lib/city-hours';
import { HoursChart } from './HoursChart';

/** The hours when a city's air is usually cleanest. Nothing for cities whose monitors show no steady daily pattern. */
export function CityHours({ cityKey, name }: { cityKey: string; name: string }) {
  const c = cityHours(cityKey);
  if (!c) return null;
  return (
    <section aria-labelledby="hours" className="rounded-xl border border-white/10 bg-[#0e141f] p-5 sm:p-6 grid lg:grid-cols-2 gap-x-12 gap-y-6">
      <div className="min-w-0 space-y-4">
        <h2 id="hours" className="text-base font-bold text-white">What time is the AQI lowest in {name}?</h2>
        <p className="text-sm text-gray-300 leading-relaxed">{cityHoursSentences(c, name).join(' ')}</p>
        <p className="text-xs text-gray-400 leading-relaxed">
          Hourly readings of {c.stations === 1 ? 'one official monitor' : `${c.stations} official monitors`} in {HOURS_META.year}. Source: CPCB network, via OpenAQ.{' '}
          <Link href="/what-time-is-aqi-lowest" className="text-emerald-400 underline">Why the time of day matters</Link>
        </p>
      </div>
      <div className="min-w-0">
        <HoursChart hours={c.winter} caption="Average winter PM2.5 by hour, µg/m³." />
      </div>
    </section>
  );
}
