import 'server-only';
import { unstable_cache } from 'next/cache';
import type { StationMeasurement } from '@/types/aqi';
import { feedWindow } from '../aqi/feed-window';
import { getFreshnessStatus, isMeasurementStale } from '../providers/cpcb';

/**
 * A copy of the last good feed read that every server instance shares. New instances start with nothing in
 * memory, so during a feed outage or rate limit they would otherwise render pages without readings.
 * Next keeps serving the stored copy when a refresh fails, which is what makes it a "last good" copy.
 */
export function lastGoodCopy<T>(read: (window: string) => Promise<T>, key: string) {
  const shared = unstable_cache(() => read(feedWindow()), [key], { revalidate: 600 });
  let savedWindow = '';
  return {
    /** Call after a good read: stores or refreshes the shared copy, once per feed window in this instance. */
    async save(): Promise<void> {
      if (savedWindow === feedWindow()) return;
      savedWindow = feedWindow();
      await shared().catch(() => undefined);
    },
    read: (): Promise<T | null> => shared().catch(() => null),
  };
}

/** Freshness is worked out when the feed is read, so an older copy has to be judged again. */
export function rejudge(s: StationMeasurement, now = new Date()): StationMeasurement {
  if (s.freshnessStatus === 'unavailable') return s;
  const t = new Date(s.lastUpdated);
  return { ...s, isStale: isMeasurementStale(t, now), freshnessStatus: getFreshnessStatus(t, now) };
}
