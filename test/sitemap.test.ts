import { describe, it, expect } from 'vitest';
import sitemap from '../src/app/sitemap';
import { DELHI_NCR_STATIONS, POPULAR_UNMONITORED_LOCALITIES } from '../src/lib/fixtures/delhi-stations';
import { placeSlug } from '../src/lib/places';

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
