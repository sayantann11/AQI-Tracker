import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { CPCBProvider } from '../src/lib/providers/cpcb';

const row = (i: number) => ({
  country: 'India', state: 'Maharashtra', city: 'Pune', station: `Monitor ${i}, Pune - MPCB`, last_update: '10-11-2026 21:00:00',
  pollutant_id: 'PM2.5', min_value: '20', max_value: '90', avg_value: '60', latitude: '18.52', longitude: '73.85',
});
const FEED = Array.from({ length: 2300 }, (_, i) => row(i));

/** The API with at most `cap` rows a page; `broken` fails the page that starts at that row. */
const api = ({ cap = 10_000, broken = -1, refuseOver = Infinity } = {}) =>
  vi.fn(async (address: string) => {
    const q = new URL(address).searchParams;
    const [offset, limit] = [Number(q.get('offset')), Number(q.get('limit'))];
    if (limit > refuseOver) return new Response('limit too large', { status: 400 });
    if (offset === broken) return new Response('', { status: 500 });
    return Response.json({ total: FEED.length, records: FEED.slice(offset, offset + Math.min(limit, cap)) });
  });

let n = 0;
const provider = () => new CPCBProvider(`key-${n++}`); // a new key never shares an earlier test's download

describe('reading the CPCB feed', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['setTimeout'] });
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });
  const run = async <T,>(p: Promise<T>) => {
    await vi.advanceTimersByTimeAsync(20_000);
    return p;
  };

  it('takes every row in one request when the API allows it', async () => {
    const fetch = api();
    vi.stubGlobal('fetch', fetch);
    const { stations, complete } = await run(provider().fetchAllIndiaStations());
    expect([stations.length, complete, fetch.mock.calls.length]).toEqual([FEED.length, true, 1]);
  });

  it('pages on from the rows it got when the API sends fewer than asked', async () => {
    const fetch = api({ cap: 1000 });
    vi.stubGlobal('fetch', fetch);
    const { stations, complete } = await run(provider().fetchAllIndiaStations());
    expect([stations.length, complete, fetch.mock.calls.length]).toEqual([FEED.length, true, 3]);
  });

  it('asks for smaller pages when the size is refused', async () => {
    vi.stubGlobal('fetch', api({ refuseOver: 1000 }));
    const { stations, complete } = await run(provider().fetchAllIndiaStations());
    expect([stations.length, complete]).toEqual([FEED.length, true]);
  });

  it('shares one download between the Delhi NCR board and the national list', async () => {
    const fetch = api();
    vi.stubGlobal('fetch', fetch);
    const p = provider();
    await run(Promise.all([p.fetchNCRStations(), p.fetchAllIndiaStations()]));
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('says when part of the feed is missing, and reads it again for the next caller', async () => {
    vi.stubGlobal('fetch', api({ cap: 1000, broken: 1000 }));
    const p = provider();
    const first = await run(p.fetchAllIndiaStations());
    expect([first.stations.length, first.complete]).toEqual([1000, false]);
    vi.stubGlobal('fetch', api({ cap: 1000 }));
    expect((await run(p.fetchAllIndiaStations())).complete).toBe(true);
  });
});
