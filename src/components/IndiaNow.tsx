import React from 'react';
import Link from 'next/link';
import type { IndiaCityRow } from '@/lib/aqi/india-ranking';

function List({ title, rows }: { title: string; rows: IndiaCityRow[] }) {
  return (
    <div className="space-y-2">
      <h3 className="text-sm text-gray-300">{title}</h3>
      <ol>
        {rows.map((r) => (
          <li key={r.key} className="border-t border-white/10">
            <Link href={`/${r.key}`} prefetch={false} className="flex items-center justify-between gap-3 py-2 text-white hover:text-emerald-400">
              <span className="font-semibold">{r.name}</span>
              <span className="font-bold tabular-nums" style={{ color: r.color }}>{r.aqi}</span>
            </Link>
          </li>
        ))}
      </ol>
    </div>
  );
}

/** Homepage block: the worst and cleanest cities right now, and the way into the rest of India. */
export function IndiaNow({ rows }: { rows: IndiaCityRow[] }) {
  const ready = rows.length >= 20;
  return (
    <section aria-labelledby="india-now" className="py-12 border-b border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 id="india-now" className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">Air across India right now</h2>
          <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
            <Link href="/most-polluted-cities-in-india" className="text-emerald-400 hover:underline">
              {ready ? `All ${rows.length} cities ranked →` : 'All cities ranked →'}
            </Link>
            <Link href="/cities" className="text-emerald-400 hover:underline">Find a city →</Link>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {ready && (
            <>
              <List title="Most polluted" rows={rows.slice(0, 5)} />
              <List title="Cleanest" rows={rows.slice(-5).reverse()} />
            </>
          )}
          <Link href="/year-in-air-2026" className="rounded-2xl bg-orange-300 hover:bg-orange-200 text-black p-6 flex flex-col justify-between gap-6">
            <span className="text-2xl font-extrabold leading-tight">How many cigarettes did your city breathe in 2026?</span>
            <span className="font-semibold">See your year in air →</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
