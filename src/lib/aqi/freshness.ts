/** CPCB publishes hourly and rows arrive about an hour late, so anything older than this is out of date. */
export const STALE_AFTER_MS = 2 * 60 * 60 * 1000;

export function isSnapshotStale(updatedIso: string, now: number = Date.now()): boolean {
  const t = Date.parse(updatedIso);
  return !Number.isFinite(t) || now - t > STALE_AFTER_MS;
}
