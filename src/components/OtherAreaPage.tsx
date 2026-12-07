import React from 'react';
import type { OtherArea, OtherCity } from '@/lib/fixtures/other-cities';
import { areaSlug } from '@/lib/fixtures/other-cities';
import { getOtherStations } from '@/lib/server/cities';
import { isActive } from '@/lib/aqi/board';
import { calculateDistanceKm } from '@/lib/utils/geo';
import { EstimatePageView } from '@/components/LocalityEstimatePage';

/** Area page for a city outside NCR: nearest stations come live from the CPCB feed. */
export async function OtherAreaPage({ city, area }: { city: OtherCity; area: OtherArea }) {
  const stations = (await getOtherStations()).filter(isActive);
  const near = stations
    .map((s) => ({ s, km: calculateDistanceKm(area.latitude, area.longitude, s.latitude, s.longitude) }))
    .filter((x) => x.km <= 15)
    .sort((a, b) => a.km - b.km)
    .slice(0, 3)
    .map(({ s, km }) => ({ key: s.id, label: `${s.name}, ${s.city}`, km, agency: s.agency ?? 'CPCB', href: null }));
  const others = city.areas
    .filter((a) => a.name !== area.name)
    .sort(
      (a, b) =>
        calculateDistanceKm(area.latitude, area.longitude, a.latitude, a.longitude) -
        calculateDistanceKm(area.latitude, area.longitude, b.latitude, b.longitude)
    )
    .slice(0, 8)
    .map((a) => ({ name: a.name, href: `/${city.key}/${areaSlug(a.name)}` }));

  return (
    <EstimatePageView
      name={area.name}
      cityName={city.name}
      cityRoute={city.key}
      path={`/${city.key}/${areaSlug(area.name)}`}
      slug={areaSlug(area.name)}
      label={`${area.name}, ${city.name}`}
      description={area.description}
      sources={area.sources}
      near={near}
      others={others}
    />
  );
}
