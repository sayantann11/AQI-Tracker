import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { UPI_ID, UPI_PAYEE_NAME, amazonLink, upiEnabled, upiPayLink } from '../src/config/monetization';
import { PURIFIER_PICKS, MASK_PICKS, RUN_ADVICE, maxRoomSqFt, roomSizeLabel } from '../src/lib/purifier-guide';
import { AQI_CATEGORIES } from '../src/lib/aqi/category';

describe('UPI tip button', () => {
  it('builds a upi://pay link with payee, name and rupees', () => {
    const link = upiPayLink();
    expect(link.startsWith('upi://pay?')).toBe(true);
    const params = new URLSearchParams(link.slice('upi://pay?'.length));
    expect(params.get('pa')).toBe(UPI_ID);
    expect(params.get('pn')).toBe(UPI_PAYEE_NAME);
    expect(params.get('cu')).toBe('INR');
    expect(params.has('am')).toBe(false);
  });

  it('has a QR code that encodes the same link', () => {
    if (!upiEnabled()) return;
    const svg = readFileSync(path.resolve(process.cwd(), 'public', 'upi-qr.svg'), 'utf8');
    const m = svg.match(/<!-- payload: (.*?) -->/);
    expect(m, 'public/upi-qr.svg must start with a payload comment').toBeTruthy();
    expect(m![1].replace(/&amp;/g, '&')).toBe(upiPayLink());
  });
});

describe('amazon product links', () => {
  it('point at amazon.in product pages', () => {
    const u = new URL(amazonLink('B000000000'));
    expect(u.hostname).toBe('www.amazon.in');
    expect(u.pathname).toBe('/dp/B000000000');
  });
});

describe('purifier guide', () => {
  it('sizes rooms at 5 air changes with a 10 ft ceiling', () => {
    // 12x14 ft room = 168 sq ft, 10 ft ceiling = 47.6 m3; x5 = 238 m3/h
    expect(maxRoomSqFt(238)).toBeGreaterThan(167);
    expect(maxRoomSqFt(238)).toBeLessThan(169);
    expect(maxRoomSqFt(0)).toBe(0);
    expect(roomSizeLabel(250)).toBe('up to about 175 sq ft');
  });

  it('lists picks smallest first with unique ids and search text', () => {
    const cadrs = PURIFIER_PICKS.map((p) => p.cadrM3h);
    expect([...cadrs].sort((a, b) => a - b)).toEqual(cadrs);
    expect(new Set(PURIFIER_PICKS.map((p) => p.id)).size).toBe(PURIFIER_PICKS.length);
    for (const p of [...PURIFIER_PICKS, ...MASK_PICKS]) expect(p.query.length).toBeGreaterThan(3);
  });

  it('gives advice for every AQI band', () => {
    expect(RUN_ADVICE.map((r) => r.categoryId).sort()).toEqual(Object.keys(AQI_CATEGORIES).sort());
  });
});
