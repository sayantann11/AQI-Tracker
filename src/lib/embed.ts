import { CITY_CENTERS, findPlace, findStation, placeSlug } from './places';
import { localityPath, stationPath } from './localities';
import { ALL_OTHER_CITIES, OTHER_CITIES, OTHER_CITY_BY_KEY, areaSlug, findOtherArea } from './fixtures/other-cities';
import { DELHI_NCR_STATIONS, POPULAR_UNMONITORED_LOCALITIES } from './fixtures/delhi-stations';

export const EMBED_KINDS = ['city', 'station', 'place'] as const;
export type EmbedKind = (typeof EMBED_KINDS)[number];

export interface EmbedOption {
  kind: EmbedKind;
  id: string;
  label: string;
}

/** Site path of the page an embed links back to, or null for an unknown target. */
export function embedTargetPath(kind: string, id: string): string | null {
  if (kind === 'city') return CITY_CENTERS[id] || OTHER_CITY_BY_KEY[id] ? `/${id}` : null;
  if (kind === 'station') {
    const s = findStation(id);
    return s ? stationPath(s) : null;
  }
  if (kind === 'place') {
    const p = findPlace(id);
    if (p) return localityPath(p);
    const o = findOtherArea(id);
    if (o) return `/${o.city.key}/${areaSlug(o.area.name)}`;
    // Widgets placed before the area got its own monitor
    const s = DELHI_NCR_STATIONS.find((s) => s.slug === id);
    return s ? stationPath(s) : null;
  }
  return null;
}

/** Every target the embed builder offers. */
export function embedOptions(): EmbedOption[] {
  const cities: EmbedOption[] = [
    ...Object.entries(CITY_CENTERS).map(([id, c]) => ({ kind: 'city' as const, id, label: c.name })),
    ...ALL_OTHER_CITIES.map((c) => ({ kind: 'city' as const, id: c.key, label: c.name })),
  ];
  const stations: EmbedOption[] = DELHI_NCR_STATIONS.map((s) => ({
    kind: 'station' as const,
    id: s.id,
    label: `${s.name}, ${s.city}`,
  }));
  const places: EmbedOption[] = [
    ...POPULAR_UNMONITORED_LOCALITIES.map((u) => ({
      kind: 'place' as const,
      id: placeSlug(u.name),
      label: `${u.name}, ${u.city}`,
    })),
    ...OTHER_CITIES.flatMap((c) =>
      c.areas.map((a) => ({ kind: 'place' as const, id: areaSlug(a.name), label: `${a.name}, ${c.name}` }))
    ),
  ];
  return [...cities, ...stations, ...places];
}
