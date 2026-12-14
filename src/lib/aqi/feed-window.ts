/**
 * CPCB publishes one reading an hour. Cached reads of the feed are keyed by a 10-minute window:
 * inside a window every page shares one read, and a new window always starts with a fresh read
 * instead of serving an old copy while it refreshes in the background.
 */
export const FEED_WINDOW_MS = 10 * 60 * 1000;

export function feedWindow(now: number = Date.now()): string {
  return String(Math.floor(now / FEED_WINDOW_MS));
}
