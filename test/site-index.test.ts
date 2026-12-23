import { describe, it, expect } from 'vitest';
import { sitePages } from '../src/lib/site-pages';
import { indiaByState, siteIndex } from '../src/lib/site-index';
import { stationSearchName, stationTitle } from '../src/lib/station-label';
import { stationSentences } from '../src/lib/aqi/station-insights';
import { DELHI_NCR_STATIONS, POPULAR_UNMONITORED_LOCALITIES } from '../src/lib/fixtures/delhi-stations';
import { SITES, STATION_FAQS, SURROUNDINGS, stationSite } from '../src/lib/fixtures/station-notes';
import { localityPath, placeAt, stationPath } from '../src/lib/localities';
import { OTHER_CITIES } from '../src/lib/fixtures/other-cities';
import { OTHER_CITY_LINKS } from '../src/components/Footer';

const BASE = 'https://airscope.online';

describe('station names and titles', () => {
  it('names the city exactly once', () => {
    expect(stationTitle({ name: 'Sector-62, Noida', city: 'Noida' })).toBe('Noida Sector 62 AQI Today – Live PM2.5 & Air Quality');
    expect(stationSearchName({ name: 'Sector-16A, Faridabad', city: 'Faridabad' })).toBe('Faridabad Sector 16A');
    expect(stationSearchName({ name: 'Vikas Sadan', city: 'Gurugram' })).toBe('Vikas Sadan Gurugram');
    expect(stationSearchName({ name: 'Dwarka Sector 8', city: 'Delhi' })).toBe('Dwarka Sector 8');
    for (const s of DELHI_NCR_STATIONS) expect(stationTitle(s).split(s.city).length - 1).toBe(1);
  });
});

describe('station pages', () => {
  it('has one address per monitor and area', () => {
    const paths = [...DELHI_NCR_STATIONS.map(stationPath), ...POPULAR_UNMONITORED_LOCALITIES.map(localityPath)];
    expect(new Set(paths).size).toBe(paths.length);
    for (const s of DELHI_NCR_STATIONS) {
      const [, city, slug] = stationPath(s).split('/');
      expect(placeAt(city, slug)).toEqual({ station: s });
    }
    expect(placeAt('noida', 'noida-sector-18')).toMatchObject({ area: { name: 'Noida Sector 18' } });
    expect(placeAt('noida', 'dwarka')).toBeNull();
  });

  it('describes only monitors that exist', () => {
    const known = new Set(DELHI_NCR_STATIONS.map((s) => s.id));
    expect([...Object.keys(SITES), ...Object.keys(SURROUNDINGS), ...Object.keys(STATION_FAQS)].filter((id) => !known.has(id))).toEqual([]);
    const about = DELHI_NCR_STATIONS.map((s) => stationSite(s.id).join(' '));
    expect(about.filter((t) => t.includes('one of six monitors')).length).toBe(6);
    expect(about.filter((t) => t.includes('one of 13 monitors')).length).toBe(13);
  });
});

describe('site index', () => {
  const india = indiaByState().flatMap((g) => g.cities.map((c) => c.href));
  const linked = new Set([...siteIndex().flatMap((c) => [c.href, ...c.stations.map((x) => x.href), ...c.areas.map((x) => x.href)]), ...india]);

  it('links every city, station and area page in the sitemaps, so none is an orphan', () => {
    const cities = [...siteIndex().map((c) => c.href), ...india];
    const paths = sitePages().map((e) => e.url.replace(BASE, ''));
    const live = paths.filter((p) => cities.some((c) => p === c || p.startsWith(`${c}/`)));
    expect(live.length).toBeGreaterThan(400);
    expect(live.filter((p) => !linked.has(p))).toEqual([]);
  });

  it('links nothing that is missing from the sitemaps', () => {
    const urls = new Set(sitePages().map((e) => e.url));
    expect([...linked].filter((p) => !urls.has(`${BASE}${p}`))).toEqual([]);
  });

  it('keeps the footer city list in step with the city data', () => {
    expect(OTHER_CITY_LINKS).toEqual(OTHER_CITIES.map((c) => [c.key, c.name]));
  });
});

describe('stationSentences', () => {
  const now = { id: 'a', when: '1 pm on 23 December', aqi: 337, category: 'Very Poor', pollutant: 'PM2.5' };
  const peers = [{ id: 'a', aqi: 337 }, { id: 'b', aqi: 400 }, { id: 'c', aqi: 200 }, { id: 'd', aqi: 210 }];

  it('compares with the city, its rank and the nearest station', () => {
    expect(stationSentences('X', 'Noida', now, 287, peers, [{ label: 'Y', km: 3.21, direction: 'east', aqi: 300 }])).toEqual([
      'At 1 pm on 23 December, the monitor at X read AQI 337 (Very Poor), mainly from PM2.5.',
      'That is 50 points above the Noida average of 287.',
      'It was the 2nd highest reading of the 4 Noida monitors reporting then.',
      'The nearest other monitor, Y, is 3.2 km to the east and read 300.',
    ]);
  });

  it('says nothing without a live reading and skips the rank for small cities', () => {
    expect(stationSentences('X', 'Noida', null, 287, peers, [])).toEqual([]);
    expect(stationSentences('X', 'Noida', now, 337, peers.slice(0, 1), [])).toEqual([
      'At 1 pm on 23 December, the monitor at X read AQI 337 (Very Poor), mainly from PM2.5.',
    ]);
  });
});
