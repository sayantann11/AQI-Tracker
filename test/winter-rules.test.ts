import { describe, it, expect } from 'vitest';
import { atAGlance } from '../src/lib/grap/schedule';
import { constructionBanOn, istToday, outsideBanOn, vehicleVerdict, type Vehicle } from '../src/lib/grap/winter-rules';

const bs4: Vehicle = { kind: 'car', fuel: 'petrol', bs: 'BS4', registered: 'outside', place: 'delhi' };
const ask = (v: Partial<Vehicle>, stage: Parameters<typeof vehicleVerdict>[1] = 'II', day = '2026-12-23') => vehicleVerdict({ ...bs4, ...v }, stage, day).answer;

describe('Delhi winter dates', () => {
  it('runs the entry ban 1 Nov to 31 Jan and the construction ban 10 Dec to 20 Jan, every year', () => {
    expect(['2026-10-31', '2026-11-01', '2027-01-31', '2027-02-01', '2027-11-01'].map(outsideBanOn)).toEqual([false, true, true, false, true]);
    expect(['2026-12-09', '2026-12-10', '2027-01-20', '2027-01-21'].map(constructionBanOn)).toEqual([false, true, true, false]);
  });
  it('uses the date in India', () => {
    expect(istToday(new Date('2027-01-31T19:00:00Z'))).toBe('2027-02-01');
  });
});

describe('vehicle check', () => {
  it('keeps petrol and diesel below BS6 from other states out of Delhi in winter', () => {
    expect(ask({})).toBe('no');
    expect(ask({ fuel: 'diesel' })).toBe('no');
    expect(ask({ kind: 'bike' })).toBe('no');
    expect(ask({}, null, '2027-02-01')).toBe('yes');
  });
  it('lets BS6, CNG and electric in at every stage', () => {
    for (const v of [{ bs: 'BS6' }, { bs: 'BS6', fuel: 'diesel' }, { fuel: 'cng' }, { fuel: 'electric' }] as Partial<Vehicle>[]) expect(ask(v, 'IV')).toBe('yes');
  });
  it('applies GRAP Stage III to BS3 petrol and BS4 diesel cars, wherever registered, but not BS4 petrol or bikes', () => {
    for (const place of ['delhi', 'ncr'] as const) {
      expect(ask({ registered: 'delhi', fuel: 'diesel', place }, 'III')).toBe('no');
      expect(ask({ registered: 'delhi', bs: 'BS3', place }, 'III')).toBe('no');
      expect(ask({ registered: 'delhi', fuel: 'diesel', place }, 'II')).toBe('yes');
      expect(ask({ registered: 'delhi', place }, 'IV')).toBe('yes');
      expect(ask({ registered: 'delhi', kind: 'bike', place }, 'IV')).toBe('yes');
    }
  });
  it('allows BS4 from other states in the rest of NCR, and leaves BS3 to the age limit', () => {
    expect(ask({ place: 'ncr' })).toBe('yes');
    expect(ask({ registered: 'delhi', bs: 'BS3' })).toBe('depends');
  });
});

it('adds the winter order to the GRAP summary only while it applies', () => {
  const get = (topic: string, day: string) => atAGlance('II', day).find((g) => g.topic === topic)!.answer;
  expect(get('Construction', '2026-12-23')).toMatch(/all construction and demolition is banned/);
  expect(get('Construction', '2027-01-25')).not.toMatch(/banned/);
  expect(get('Cars', '2026-12-23')).toMatch(/unless they are BS6/);
  expect(get('Cars', '2027-03-01')).toBe(atAGlance('II').find((g) => g.topic === 'Cars')!.answer);
});
