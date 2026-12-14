import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { OpenAQProvider, resetOpenAQState, readRateLimit, backoffSeconds } from '../src/lib/providers/openaq';

const recent = () => new Date(Date.now() - 30 * 60 * 1000).toISOString();
const locations = (n: number) => ({
  results: Array.from({ length: n }, (_, i) => ({
    id: 1000 + i,
    name: `Station ${i}`,
    coordinates: { latitude: 28.6, longitude: 77.2 },
    datetimeLast: { utc: recent() },
    sensors: [],
  })),
});
const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', ...headers } });

describe('OpenAQ rate limiting', () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    resetOpenAQState();
    fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('stops sending requests after a 429 instead of finishing the batch', async () => {
    fetchMock.mockImplementation(async (url: string) => {
      if (url.includes('/latest')) return json({ message: 'Too many requests' }, 429, { 'x-ratelimit-reset': '45' });
      return json(locations(30), 200, { 'x-ratelimit-remaining': '59', 'x-ratelimit-reset': '60' });
    });
    await new OpenAQProvider('k').fetchStations();
    // 1 list call + one chunk of 5, not 1 + 25
    expect(fetchMock).toHaveBeenCalledTimes(6);
  });

  it('pauses before the budget runs out, using x-ratelimit-remaining', async () => {
    fetchMock.mockResolvedValue(json(locations(30), 200, { 'x-ratelimit-remaining': '3', 'x-ratelimit-reset': '40' }));
    await new OpenAQProvider('k').fetchStations();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('does not retry a failed refresh within 10 minutes', async () => {
    fetchMock.mockResolvedValue(json({ message: 'Unauthorized' }, 401));
    await expect(new OpenAQProvider('k').fetchStations()).rejects.toThrow(/401/);
    await expect(new OpenAQProvider('k').fetchStations()).rejects.toThrow(/skipped/);
    await expect(new OpenAQProvider('k').fetchStations()).rejects.toThrow(/skipped/);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('shares one refresh between concurrent callers', async () => {
    fetchMock.mockImplementation(async (url: string) =>
      url.includes('/latest') ? json({ results: [] }) : json(locations(3))
    );
    await Promise.all([new OpenAQProvider('k').fetchStations(), new OpenAQProvider('k').fetchStations()]);
    expect(fetchMock).toHaveBeenCalledTimes(4); // 1 list + 3 latest, once
  });

  it('reads the rate-limit and Retry-After headers', () => {
    expect(readRateLimit(new Headers({ 'x-ratelimit-remaining': '12', 'x-ratelimit-reset': '33' }))).toEqual({
      remaining: 12,
      resetSeconds: 33,
    });
    expect(readRateLimit(new Headers())).toBeNull();
    expect(backoffSeconds(new Headers({ 'retry-after': '20', 'x-ratelimit-reset': '50' }))).toBe(20);
    expect(backoffSeconds(new Headers({ 'x-ratelimit-reset': '50' }))).toBe(50);
    expect(backoffSeconds(new Headers())).toBe(60);
  });
});
