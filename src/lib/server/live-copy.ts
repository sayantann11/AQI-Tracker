import 'server-only';
import { unstable_cache } from 'next/cache';
import { REFRESH_AFTER_MS } from '../aqi/freshness';

/**
 * CPCB publishes once an hour, so a page may open with a copy up to an hour old instead of making the visitor
 * wait for the feed. The page shows the time of the reading and the browser then swaps in the newest one.
 */
const PAGE_MAX_AGE_MS = 60 * 60 * 1000;
/** Longest wait for the feed before an older copy is used (CPCB can be slow). */
const WAIT_MS = 9000;

export interface Copy<T> {
  /** When the feed was read, ms since 1970 */
  readAt: number;
  value: T;
}

/** Thrown by a reader that got only part of the data: used when there is no other copy, and never stored. */
export class IncompleteRead<T> extends Error {
  readonly #value: T;
  constructor(value: T) {
    super('INCOMPLETE_READ');
    this.#value = value; // private, so logging the error doesn't print the whole feed
  }
  get value() {
    return this.#value;
  }
}

const partOf = <T>(e: unknown): Copy<T> | null => (e instanceof IncompleteRead ? { readAt: Date.now(), value: e.value } : null);

/**
 * A slow feed read, shared by every server instance. The returned function gives the newest copy that is at most
 * `maxAgeMs` old, reads the feed when there is none, and falls back to any older copy when that fails.
 */
export function liveCopy<T>(key: string, read: () => Promise<T>) {
  /** This instance's own copy saves a trip to the shared one. */
  let own: Copy<T> | null = null;
  let running: Promise<Copy<T>> | null = null;

  const refresh = (): Promise<Copy<T>> => {
    running ??= read()
      .then((value) => (own = { readAt: Date.now(), value }))
      .finally(() => {
        running = null;
      });
    return running;
  };

  // Next returns the stored copy at once, however old, and refreshes it in the background when it is due.
  // If that fails the stored copy stays, which is what keeps readings on the page during an outage.
  const shared = unstable_cache(refresh, [key], { revalidate: REFRESH_AFTER_MS / 1000 });

  return async (maxAgeMs = PAGE_MAX_AGE_MS): Promise<Copy<T> | null> => {
    const age = (c: Copy<T>) => Date.now() - c.readAt;
    if (own && age(own) < Math.min(REFRESH_AFTER_MS, maxAgeMs)) return own;

    let timer: ReturnType<typeof setTimeout> | undefined;
    const tooSlow = new Promise<null>((resolve) => {
      timer = setTimeout(() => resolve(null), WAIT_MS);
    });
    try {
      let part: Copy<T> | null = null;
      const failed = (e: unknown) => {
        part = partOf<T>(e);
        return null;
      };
      const stored = await Promise.race([shared().catch(failed), tooSlow]);
      const best = [own, stored].filter((c): c is Copy<T> => c !== null).sort((a, b) => b.readAt - a.readAt)[0] ?? null;
      if (best && age(best) < maxAgeMs) return best;
      // Too old to show if the feed answers. With nothing stored, `shared` has just tried the feed itself.
      const latest = stored ? await Promise.race([refresh().catch(failed), tooSlow]) : null;
      return latest ?? best ?? part;
    } finally {
      clearTimeout(timer);
    }
  };
}
