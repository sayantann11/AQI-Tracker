import { describe, it, expect } from 'vitest';
import { isSnapshotStale, STALE_AFTER_MS } from '../src/lib/aqi/freshness';

describe('isSnapshotStale', () => {
  const now = Date.parse('2026-12-07T05:00:00Z');
  it('treats a reading from the last hour as fresh', () => {
    expect(isSnapshotStale('2026-12-07T04:30:00Z', now)).toBe(false);
  });
  it('treats a 12-hour-old reading as stale', () => {
    expect(isSnapshotStale('2026-12-06T17:00:00Z', now)).toBe(true);
  });
  it('treats exactly the limit as fresh and bad dates as stale', () => {
    expect(isSnapshotStale(new Date(now - STALE_AFTER_MS).toISOString(), now)).toBe(false);
    expect(isSnapshotStale('not a date', now)).toBe(true);
  });
});
