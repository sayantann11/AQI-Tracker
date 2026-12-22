'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';

export interface PickerCity {
  key: string;
  name: string;
  state: string;
  cigarettes: number;
}

/** Type to find a city. Shows well-known cities until something is typed. */
export function YearCityPicker({ cities, popular }: { cities: PickerCity[]; popular: string[] }) {
  const [q, setQ] = useState('');
  const shown = useMemo(() => {
    const term = q.trim().toLowerCase();
    if (!term) return popular.map((k) => cities.find((c) => c.key === k)).filter((c): c is PickerCity => !!c);
    return cities
      .filter((c) => c.name.toLowerCase().includes(term) || c.state.toLowerCase().includes(term))
      .sort((a, b) => Number(b.name.toLowerCase().startsWith(term)) - Number(a.name.toLowerCase().startsWith(term)) || a.name.localeCompare(b.name))
      .slice(0, 24);
  }, [q, cities, popular]);

  return (
    <div className="space-y-4">
      <label className="block">
        <span className="block text-sm text-stone-300 mb-2">Find your city</span>
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Pune, Jaipur, Guwahati…"
          className="w-full max-w-md rounded-xl bg-stone-900 border border-stone-600 focus:border-orange-300 outline-none px-4 py-3 text-lg text-white placeholder:text-stone-500"
        />
      </label>
      {shown.length > 0 ? (
        <ul className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
          {shown.map((c) => (
            <li key={c.key}>
              <Link
                href={`/year-in-air-2026/${c.key}`}
                prefetch={false}
                className="block h-full rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 px-4 py-3"
              >
                <span className="block font-semibold text-white">{c.name}</span>
                <span className="block text-xs text-stone-400">{c.state}</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-stone-300">
          Not enough official readings this year for &ldquo;{q}&rdquo;. Try the nearest bigger city, or see{' '}
          <Link href="/cities" className="text-orange-300 underline">live AQI for every city</Link>.
        </p>
      )}
    </div>
  );
}
