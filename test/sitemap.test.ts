import { describe, it, expect } from 'vitest';
import sitemap from '../src/app/sitemap';
import { GET as moreSitemap } from '../src/app/sitemap-more.xml/route';
import { MAIN_CITIES, sitePages } from '../src/lib/site-pages';
import robots from '../src/app/robots';
import { DELHI_NCR_STATIONS, POPULAR_UNMONITORED_LOCALITIES } from '../src/lib/fixtures/delhi-stations';
import { placeSlug } from '../src/lib/places';
import { OTHER_CITIES, OTHER_CITY_BY_KEY, areaSlug } from '../src/lib/fixtures/other-cities';

describe('sitemap', () => {
  it('lists every URL once', () => {
    const urls = sitemap().map((e) => e.url);
    expect(new Set(urls).size).toBe(urls.length);
  });

  it('has no unmonitored locality whose slug collides with a station page in the same city', () => {
    const stationKeys = new Set(DELHI_NCR_STATIONS.map((s) => `${s.city}/${s.slug}`));
    const clashes = POPULAR_UNMONITORED_LOCALITIES.filter((u) => stationKeys.has(`${u.city}/${placeSlug(u.name)}`));
    expect(clashes.map((c) => c.name)).toEqual([]);
  });
});

describe('locality pages', () => {
  it('gives every unmonitored locality a unique slug (share cards look places up by slug)', () => {
    const slugs = POPULAR_UNMONITORED_LOCALITIES.map((u) => placeSlug(u.name));
    expect(new Set(slugs).size).toBe(slugs.length);
  });

  it('lists the new Noida and Gurugram areas and Saket in the sitemap', () => {
    const urls = sitemap().map((e) => e.url);
    for (const p of ['/delhi/saket', '/noida/noida-sector-18', '/noida/noida-sector-137', '/gurugram/dlf-phase-1', '/gurugram/sohna-road']) {
      expect(urls).toContain(`https://airscope.online${p}`);
    }
  });
});

describe('other cities', () => {
  it('lists each city and its areas', () => {
    const urls = sitemap().map((e) => e.url);
    for (const c of OTHER_CITIES) {
      expect(urls).toContain(`https://airscope.online/${c.key}`);
      for (const a of c.areas) expect(urls).toContain(`https://airscope.online/${c.key}/${areaSlug(a.name)}`);
    }
  });

  it('keeps area slugs unique across every city and the NCR area list (share cards look places up by slug)', () => {
    const slugs = [
      ...POPULAR_UNMONITORED_LOCALITIES.map((u) => placeSlug(u.name)),
      ...OTHER_CITIES.flatMap((c) => c.areas.map((a) => areaSlug(a.name))),
    ];
    expect(slugs.filter((s, i) => slugs.indexOf(s) !== i)).toEqual([]);
  });

  it('does not reuse a feed city name or key', () => {
    const keys = OTHER_CITIES.map((c) => c.key);
    const feeds = OTHER_CITIES.flatMap((c) => c.feedNames);
    expect(new Set(keys).size).toBe(keys.length);
    expect(new Set(feeds).size).toBe(feeds.length);
  });
});

describe('sitemap dates', () => {
  it('gives live pages no lastModified and keeps real dates on fixed pages', () => {
    const entries = sitemap();
    expect(entries.find((e) => e.url === 'https://airscope.online/delhi')!.lastModified).toBeUndefined();
    expect(entries.find((e) => e.url === 'https://airscope.online/delhi/saket')!.lastModified).toBeUndefined();
    expect(entries.find((e) => e.url === 'https://airscope.online/about')!.lastModified).toBeDefined();
  });
});

describe('main and extra sitemap', () => {
  it('splits every page between the two, once', async () => {
    const more = [...(await moreSitemap().text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
    const main = sitemap().map((e) => e.url);
    expect([...main, ...more].sort()).toEqual(sitePages().map((p) => p.url).sort());
    expect(new Set([...main, ...more]).size).toBe(main.length + more.length);
    for (const p of ['', '/pune', '/year-in-air-2026/pune', '/mumbai/bandra-kurla-complex', '/grap']) expect(main).toContain(`https://airscope.online${p}`);
    for (const p of ['/sheohar', '/year-in-air-2026/charkhi-dadri']) expect(more).toContain(`https://airscope.online${p}`);
  });

  it('only names cities that have a page', () => {
    expect([...MAIN_CITIES].filter((k) => !OTHER_CITY_BY_KEY[k])).toEqual([]);
  });

  it('gives no page a date from before the site existed', () => {
    for (const e of sitemap()) if (e.lastModified) expect(+new Date(e.lastModified)).toBeGreaterThan(Date.parse('2026-11-09'));
  });
});

describe('robots.txt', () => {
  it('has one group for every crawler and leaves the share images readable', () => {
    const { rules } = robots();
    expect(Array.isArray(rules)).toBe(false);
    expect(rules).toMatchObject({ userAgent: '*', allow: expect.arrayContaining(['/api/card', '/api/ranking-card', '/api/year-card']) });
  });
});
