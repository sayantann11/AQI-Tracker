import React from 'react';
import { MapPin } from 'lucide-react';
import Link from '@/components/Link';
import { getCityAreaRows } from '@/lib/server/city-areas';
import { areaExtremes, newestAreaReading } from '@/lib/aqi/city-areas';

function istTime(iso: string): string {
  return new Date(iso).toLocaleString('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
    day: 'numeric',
    month: 'short',
    timeZone: 'Asia/Kolkata',
  });
}

/** Live AQI of every monitor and area we cover in a Delhi NCR city, highest first. */
export async function CityAreaTable({ cityKey, name }: { cityKey: string; name: string }) {
  const rows = await getCityAreaRows(cityKey);
  if (rows.length === 0) return null;
  const extremes = areaExtremes(rows);
  const updated = newestAreaReading(rows);
  const hasEstimates = rows.some((r) => !r.measured);

  return (
    <section aria-labelledby="areas" className="space-y-4">
      <h2 id="areas" className="text-xl font-bold text-white flex items-center gap-2">
        <MapPin className="w-5 h-5 text-emerald-400" />
        <span>{name} AQI by area right now</span>
      </h2>

      {extremes ? (
        <p className="text-sm text-gray-300 max-w-3xl leading-relaxed">
          Of the {extremes.count} official monitors reporting in {name}, {extremes.worst.label} has the highest AQI at{' '}
          {extremes.worst.aqi} ({extremes.worst.category}) and {extremes.best.label} the lowest at {extremes.best.aqi} (
          {extremes.best.category}).{updated ? ` Latest reading: ${istTime(updated)} IST.` : ''}
        </p>
      ) : (
        <p className="text-sm text-gray-300">Too few monitors are reporting right now to compare areas.</p>
      )}

      <div className="overflow-x-auto rounded-2xl border border-white/10 bg-[#0e141f]">
        <table className="w-full text-sm">
          <caption className="sr-only">Live AQI for every area we cover in {name}, highest first</caption>
          <thead className="bg-white/5 text-gray-400 text-xs uppercase tracking-wide">
            <tr>
              <th scope="col" className="px-3 sm:px-4 py-3 text-left">Area</th>
              <th scope="col" className="px-3 sm:px-4 py-3 text-right">AQI</th>
              <th scope="col" className="hidden sm:table-cell px-4 py-3 text-right">PM2.5 <span className="normal-case">(µg/m³)</span></th>
              <th scope="col" className="px-3 sm:px-4 py-3 text-right">Source</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.key} className="border-t border-white/10 text-gray-200">
                <th scope="row" className="px-3 sm:px-4 py-3 text-left font-semibold text-white">
                  <Link href={r.href} className="hover:text-emerald-400">
                    {r.label}
                  </Link>
                </th>
                <td className="px-3 sm:px-4 py-3 text-right tabular-nums">
                  {r.aqi !== null ? (
                    <>
                      <span className="font-bold" style={{ color: r.color ?? undefined }}>
                        {r.measured ? '' : '≈'}
                        {r.aqi}
                      </span>{' '}
                      <span className="block sm:inline text-xs text-gray-400">{r.category}</span>
                    </>
                  ) : (
                    <span className="text-xs text-gray-400">No reading</span>
                  )}
                </td>
                <td className="hidden sm:table-cell px-4 py-3 text-right tabular-nums">
                  {r.pm25 !== null ? Math.round(r.pm25) : '–'}
                </td>
                <td className="px-3 sm:px-4 py-3 text-right text-xs text-gray-400">{r.measured ? 'Monitor' : 'Estimate'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {hasEstimates && (
        <p className="text-xs text-gray-400">
          Areas marked ≈ have no official monitor, so we estimate their AQI from the nearest CPCB stations.
        </p>
      )}
    </section>
  );
}
