import { describe, it, expect } from 'vitest';
import { CPCBProvider, cleanStationName } from '../src/lib/providers/cpcb';
import { mergeProviderStations } from '../src/lib/providers/manager';

// Names and positions as the CPCB feed publishes them
const FEED: Array<[station: string, city: string, lat: number, lng: number, sub: number]> = [
  ['NSIT Dwarka, Delhi - CPCB', 'Delhi', 28.60909, 77.0325413, 202],
  ['Dwarka-Sector 8, Delhi - DPCC', 'Delhi', 28.5710274, 77.0719006, 352],
  ['Vasundhara Enclave, Delhi - DPCC', 'Delhi', 28.6, 77.32, 119],
  ['Vasundhara, Ghaziabad - UPPCB', 'Ghaziabad', 28.6603346, 77.3572563, 309],
  ['Ved Vihar-Loni, Ghaziabad - UPPCB', 'Ghaziabad', 28.74, 77.26, 415],
  ['Loni, Ghaziabad - UPPCB', 'Ghaziabad', 28.757294, 77.278792, 297],
  ['Burari,Delhi-DPCC', 'Delhi', 28.75, 77.2, 281],
  ['Burari Crossing, New Delhi - IMD', 'Delhi', 28.7256504, 77.2011573, 339],
  ['NISE Gwal Pahari, Gurugram - IMD', 'Gurugram', 28.4226, 77.1489, 269],
  ['Teri Gram, Gurugram - HSPCB', 'Gurugram', 28.4275, 77.1465, 284],
  ['Rohini, Delhi - DPCC', 'Delhi', 28.732528, 77.11992, 376],
  ['Okhla Phase-2, Delhi - DPCC', 'Delhi', 28.530785, 77.271255, 387],
  ['Pusa, Delhi - DPCC', 'Delhi', 28.639645, 77.146262, 331],
  ['Pusa, Delhi - IMD', 'Delhi', 28.6396, 77.1463, 278],
];
const rows = FEED.map(([station, city, latitude, longitude, v]) => ({
  country: 'India', state: 'X', city, station, last_update: '22-12-2026 21:00:00', pollutant_id: 'PM2.5',
  min_value: v, max_value: v, avg_value: v, latitude, longitude,
})) as any[];
const stations = new CPCBProvider('test').normalizeRecords(rows);
const aqi = (id: string) => stations.find((s) => s.id === id)?.aqi;

describe('station identity', () => {
  it('gives each registry page its own station, never a neighbour with a similar name', () => {
    expect(aqi('delhi-dwarka-sec8')).toBe(352);
    expect(aqi('ghaziabad-vasundhara')).toBe(309);
    expect(aqi('ghaziabad-loni')).toBe(297);
    expect(aqi('delhi-burari')).toBe(339);
    expect(aqi('gurugram-teri-gram')).toBe(284);
    expect(aqi('gurugram-gwal-pahari')).toBe(269);
    expect(aqi('delhi-rohini-sec16')).toBe(376);
    expect(aqi('delhi-okhla-ph2')).toBe(387);
  });
  it('keeps the rest as stations of their own city with unique ids', () => {
    expect(stations.find((s) => s.name === 'Vasundhara Enclave')).toMatchObject({ city: 'Delhi', aqi: 119 });
    expect(new Set(stations.map((s) => s.id)).size).toBe(FEED.length);
    expect(mergeProviderStations(stations, [])).toHaveLength(FEED.length);
  });
  it('cleans the names the feed really uses', () => {
    expect(cleanStationName('Thavakkara, Kannur - Kerala PCB', 'Kannur')).toBe('Thavakkara');
    expect(cleanStationName('Katargam, Surat - Nexteng Enviro', 'Surat')).toBe('Katargam');
    expect(cleanStationName('IHBAS, Dilshad Garden,New Delhi - CPCB', 'Delhi')).toBe('IHBAS, Dilshad Garden');
    expect(cleanStationName('Bhayandar East, Mira-Bhayandar-MPCB', 'Mira-Bhayandar')).toBe('Bhayandar East');
    expect(cleanStationName('Railway Lines, Solapur - MPCB (Formerly know as Solapur, Solapur - MPCB)', 'Solapur')).toBe('Railway Lines');
    expect(cleanStationName('Kherwadi_Bandra East, Mumbai - MPCB', 'Mumbai')).toBe('Kherwadi, Bandra East');
  });
});
