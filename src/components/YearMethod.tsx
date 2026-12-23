import React from 'react';
import { longDate, YEAR_META } from '@/lib/year-in-air';

/** Where the numbers come from and what they can't say. Shown on every Year in Air page. */
export function YearMethod({ days }: { days?: number }) {
  return (
    <section aria-labelledby="method" className="space-y-3 border-t border-white/10 pt-8 text-sm text-stone-300 leading-relaxed max-w-3xl">
      <h2 id="method" className="text-lg font-bold text-white">How this is worked out</h2>
      <p>
        The PM2.5 numbers are readings from official CPCB-network stations, 1 January to {longDate(YEAR_META.end)} {YEAR_META.year}, taken from the{' '}
        <a href="https://openaq.org" className="text-orange-300 underline" rel="noopener noreferrer" target="_blank">OpenAQ</a> archive.
        {days !== undefined && ` This city has enough readings on ${days} of those ${YEAR_META.totalDays} days.`} The archive is missing some days for
        every city, including 11 to 20 January, so the true worst day may not be here. Each month counts by its length, so missing days
        don&apos;t favour one season. Cities with fewer than 220 days are left out.
      </p>
      <p>
        The cigarette number uses the{' '}
        <a href="https://berkeleyearth.org/air-pollution-and-cigarette-equivalence/" className="text-orange-300 underline" rel="noopener noreferrer" target="_blank">
          Berkeley Earth
        </a>{' '}
        rule of thumb: a day in air with 22 µg/m³ of PM2.5 harms health about as much as one cigarette. It is a rough comparison for
        someone outdoors all day, not a medical measurement. Indoor air, masks and your own street all change it.{' '}
        <a href="/aqi-to-cigarettes" className="text-orange-300 underline">Try any AQI in the calculator</a>.
      </p>
      <p>India&apos;s daily limit for PM2.5 is 60 µg/m³. Source: CPCB, via OpenAQ.</p>
    </section>
  );
}
