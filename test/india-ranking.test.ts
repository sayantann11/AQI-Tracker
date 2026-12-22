import { describe, expect, it } from 'vitest';
import { placeOf, rankSentences, rankStates, type IndiaCityRow } from '../src/lib/aqi/india-ranking';
import { ALL_OTHER_CITIES, feedCityKey } from '../src/lib/fixtures/other-cities';

const row = (key: string, aqi: number, state = 'S'): IndiaCityRow => ({
  key, name: key, state, aqi, category: '', color: '', pm25: null, cigarettes: null, stations: 1, lastUpdated: '', lat: 0, lng: 0,
});

describe('India ranking', () => {
  const rows = [row('delhi', 300), row('b', 200), row('c', 200), row('d', 100), ...Array.from({ length: 20 }, (_, i) => row(`x${i}`, 90 - i))];

  it('gives cities on the same AQI the same place', () => {
    expect([placeOf(rows, 'delhi'), placeOf(rows, 'b'), placeOf(rows, 'c'), placeOf(rows, 'd')]).toEqual([1, 2, 2, 4]);
    expect(placeOf(rows, 'nowhere')).toBeNull();
  });

  it('writes nothing when too few cities report', () => {
    expect(rankSentences(rows.slice(0, 5), 'b')).toEqual([]);
    expect(rankSentences(rows, 'd').join(' ')).toContain('4th most polluted of the 24');
    expect(rankSentences(rows, 'd').join(' ')).toContain('200 points higher');
  });

  it('skips states with fewer than three cities', () => {
    expect(rankStates([row('a', 100, 'A'), row('b', 90, 'A'), row('c', 80, 'A'), row('z', 400, 'Z')])).toMatchObject([{ state: 'A', aqi: 90, cities: 3 }]);
  });

  it('tells same-name cities apart by state', () => {
    expect(feedCityKey('Aurangabad', 'Maharashtra')).toBe('aurangabad');
    expect(feedCityKey('Aurangabad', 'Bihar')).toBe('aurangabad-bihar');
  });

  it('has one page per city, all inside India', () => {
    expect(new Set(ALL_OTHER_CITIES.map((c) => c.key)).size).toBe(ALL_OTHER_CITIES.length);
    for (const c of ALL_OTHER_CITIES) {
      expect(c.latitude > 6 && c.latitude < 37 && c.longitude > 68 && c.longitude < 98, c.key).toBe(true);
    }
  });
});
