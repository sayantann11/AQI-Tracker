/**
 * Opens the homepage dashboard on one station. The choice sits after the # on purpose: Google reads every
 * /?station=… address as another copy of the homepage, and those copies took 14 of its 48 page visits in
 * the week of 13 December 2026.
 */
export const homeStationHref = (stationId: string) => `/#${new URLSearchParams({ station: stationId })}`;

/** The dashboard choice in an address: after the #, or in the query of links shared before December 2026. */
export function readHomeChoice(url: { hash: string; search: string }): { station: string | null; loc: string | null } {
  const hash = new URLSearchParams(url.hash.replace(/^#/, ''));
  const query = new URLSearchParams(url.search);
  const pick = (key: string) => hash.get(key) ?? (hash.has('station') || hash.has('loc') ? null : query.get(key));
  return { station: pick('station'), loc: pick('loc') };
}
