import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

vi.mock('server-only', () => ({}));

/** Next's shared cache: a stored entry is returned at once, however old, and refreshed in the background when due. */
const store = vi.hoisted(() => new Map<string, { at: number; value: unknown }>());
vi.mock('next/cache', () => ({
  unstable_cache: (read: () => Promise<unknown>, [key]: string[], { revalidate }: { revalidate: number }) => async () => {
    const fill = async () => {
      const value = await read();
      store.set(key, { at: Date.now(), value });
      return value;
    };
    const hit = store.get(key);
    if (!hit) return fill();
    if (Date.now() - hit.at > revalidate * 1000) fill().catch(() => {});
    return hit.value;
  },
}));

import { IncompleteRead, liveCopy } from '../src/lib/server/live-copy';

const MINUTE = 60_000;
let n = 0;
const freshKey = () => `k${n++}`;
/** What another server instance stored some minutes ago */
const stored = (key: string, value: string, minutesAgo: number) => {
  const at = Date.now() - minutesAgo * MINUTE;
  store.set(key, { at, value: { readAt: at, value } });
};
const slowly = <T,>(ms: number, value: T) => new Promise<T>((r) => setTimeout(() => r(value), ms));

describe('liveCopy', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('gives a page the stored copy without waiting, and has the newest one ready for the next visitor', async () => {
    const key = freshKey();
    stored(key, 'old', 40);
    const get = liveCopy(key, () => slowly(6000, 'new'));
    expect((await get())?.value).toBe('old'); // resolves without any time passing
    await vi.advanceTimersByTimeAsync(6000);
    expect((await get())?.value).toBe('new');
  });

  it('waits for the feed when the stored copy is older than asked for', async () => {
    const key = freshKey();
    stored(key, 'old', 40);
    const read = vi.fn(() => slowly(2000, 'new'));
    const result = liveCopy(key, read)(10 * MINUTE);
    await vi.advanceTimersByTimeAsync(2000);
    expect((await result)?.value).toBe('new');
    expect(read).toHaveBeenCalledTimes(1); // the background refresh is the one it waits for
  });

  it('falls back to the old copy when the feed fails or is too slow', async () => {
    const down = freshKey();
    stored(down, 'old', 300);
    expect((await liveCopy(down, () => Promise.reject(new Error('down')))())?.value).toBe('old');

    const slow = freshKey();
    stored(slow, 'old', 300);
    const result = liveCopy(slow, () => slowly(60_000, 'new'))();
    await vi.advanceTimersByTimeAsync(9000);
    expect((await result)?.value).toBe('old');
  });

  it('uses part of the data only when there is nothing else, and never stores it', async () => {
    const part = () => Promise.reject(new IncompleteRead('part'));
    const empty = freshKey();
    expect((await liveCopy(empty, part)())?.value).toBe('part');
    expect(store.has(empty)).toBe(false);

    const full = freshKey();
    stored(full, 'old', 300);
    expect((await liveCopy(full, part)())?.value).toBe('old');
  });

  it('reads the feed once for visitors who arrive together', async () => {
    const read = vi.fn(() => slowly(1000, 'new'));
    const get = liveCopy(freshKey(), read);
    const all = Promise.all([get(), get(), get(MINUTE)]);
    await vi.advanceTimersByTimeAsync(1000);
    expect((await all).map((c) => c?.value)).toEqual(['new', 'new', 'new']);
    expect(read).toHaveBeenCalledTimes(1);
  });

  it('gives nothing when there has never been any data', async () => {
    expect(await liveCopy(freshKey(), () => Promise.reject(new Error('down')))()).toBeNull();
  });
});
