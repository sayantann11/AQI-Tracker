import React from 'react';
import Link from '@/components/Link';
import { POPULAR_UNMONITORED_LOCALITIES, type StationMetadata } from '@/lib/fixtures/delhi-stations';
import { ESTIMATE_RADIUS_KM, hasStationNearby, localityPath, nearestStations } from '@/lib/localities';
import { stationSearchName } from '@/lib/station-label';
import { calculateDistanceKm } from '@/lib/utils/geo';

/** Closest places with their own page, stations and areas together, across city borders. */
export function NearbyPlaces({ station }: { station: StationMetadata }) {
  const stations = nearestStations(station.latitude, station.longitude, 9)
    .filter((n) => n.station.id !== station.id)
    .map((n) => ({ name: stationSearchName(n.station), href: n.path, km: n.km }));
  const areas = POPULAR_UNMONITORED_LOCALITIES
    .filter(hasStationNearby)
    .map((u) => ({
      name: u.name,
      href: localityPath(u),
      km: calculateDistanceKm(station.latitude, station.longitude, u.latitude, u.longitude),
    }))
    .sort((a, b) => a.km - b.km)
    .slice(0, 9);
  const places = [...stations, ...areas].filter((p) => p.km <= ESTIMATE_RADIUS_KM).sort((a, b) => a.km - b.km);
  return (
    <section className="pt-4 border-t border-white/10 space-y-3">
      <h2 className="text-sm font-bold text-white">AQI near {stationSearchName(station)}</h2>
      <ul className="flex flex-wrap gap-2 text-xs">
        {places.map((p) => (
          <li key={p.href}>
            <Link
              href={p.href}
              className="inline-block px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-gray-200"
            >
              {p.name} AQI <span className="text-gray-400">{p.km.toFixed(1)} km</span>
            </Link>
          </li>
        ))}
        <li>
          <Link
            href="/cities"
            className="inline-block px-3 py-1.5 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/20 text-emerald-400 font-medium"
          >
            All cities and areas →
          </Link>
        </li>
      </ul>
    </section>
  );
}
