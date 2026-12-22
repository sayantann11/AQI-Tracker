import React from 'react';
import Link from 'next/link';
import { siteIndex } from '@/lib/site-index';

const chip = 'inline-block px-3 py-1.5 rounded-xl border transition-colors';
const plain = `${chip} bg-white/5 hover:bg-white/10 border-white/10 text-gray-300 hover:text-white`;

/** Homepage links to every city page and every official station page. */
export function CityDirectory() {
  const cities = siteIndex();
  const stations = cities.flatMap((c) => c.stations);
  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <h3 className="text-sm font-bold text-white">AQI by city</h3>
        <ul className="flex flex-wrap gap-2 text-xs">
          {cities.map((c) => (
            <li key={c.href}>
              <Link href={c.href} prefetch={false} className={plain}>{c.name} AQI</Link>
            </li>
          ))}
          <li>
            <Link href="/cities" prefetch={false} className={`${chip} bg-emerald-500/10 hover:bg-emerald-500/20 border-emerald-500/20 text-emerald-400 font-semibold`}>
              All cities and areas →
            </Link>
          </li>
          <li>
            <Link href="/most-polluted-cities-in-india" prefetch={false} className={`${chip} bg-red-500/10 hover:bg-red-500/20 border-red-500/20 text-red-300 font-semibold`}>
              Most polluted cities in India →
            </Link>
          </li>
          <li>
            <Link href="/grap" prefetch={false} className={`${chip} bg-amber-500/10 hover:bg-amber-500/20 border-amber-500/20 text-amber-300 font-semibold`}>
              GRAP stage today →
            </Link>
          </li>
          <li>
            <Link href="/most-polluted-areas-today" prefetch={false} className={`${chip} bg-red-500/10 hover:bg-red-500/20 border-red-500/20 text-red-300 font-semibold`}>
              Most polluted areas in Delhi NCR →
            </Link>
          </li>
        </ul>
      </div>
      <div className="space-y-3">
        <h3 className="text-sm font-bold text-white">Official stations in Delhi NCR</h3>
        <ul className="flex flex-wrap gap-2 text-xs">
          {stations.map((s) => (
            <li key={s.href}>
              <Link href={s.href} prefetch={false} className={plain}>{s.name} AQI</Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
