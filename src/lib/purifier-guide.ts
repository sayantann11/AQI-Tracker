/**
 * Content for /air-purifiers: product picks and the room-size maths behind them.
 *
 * Prices are rough bands from Indian retailer listings (Amazon India bestseller roundups, Flipkart, 1mg) seen
 * between October and December 2026. They move almost weekly, so the page shows them as "about" figures and sends
 * people to Amazon for the live price. Review the list at the start of each winter (see GUIDE_REVIEWED).
 *
 * Links are Amazon India searches for the exact model name, not product ids, so a relisted product never leaves
 * a dead link. The Associates tag is added in src/config/monetization.ts.
 */
import { FT_PER_M } from '@/lib/aqi/purifier';

/** Date (IST) the picks and prices were last checked. Shown on the page and used as the sitemap date. */
export const GUIDE_REVIEWED = '2026-12-14';

/** Air changes per hour the guide sizes for: about the AHAM 2/3 rule, and right for Poor-to-Severe Delhi days. */
export const GUIDE_ACH = 5;
export const GUIDE_CEILING_FT = 10;

/** Largest floor area (sq ft) a purifier with this PM2.5 CADR can clean at `ach` changes an hour. */
export function maxRoomSqFt(cadrM3h: number, ceilingFt = GUIDE_CEILING_FT, ach = GUIDE_ACH): number {
  if (!(cadrM3h > 0 && ceilingFt > 0 && ach > 0)) return 0;
  const ceilingM = ceilingFt / FT_PER_M;
  const areaSqM = cadrM3h / ach / ceilingM;
  return areaSqM * FT_PER_M * FT_PER_M;
}

/** Floor area rounded down to the nearest 5 sq ft, for display. */
export function roomSizeLabel(cadrM3h: number): string {
  const sqft = Math.floor(maxRoomSqFt(cadrM3h) / 5) * 5;
  return `up to about ${sqft} sq ft`;
}

export interface PurifierPick {
  id: string;
  name: string;
  /** PM2.5 / smoke CADR in m³/h as the maker or retailer lists it. */
  cadrM3h: number;
  filter: string;
  /** Rough price in rupees, e.g. "₹5,000". */
  price: string;
  bestFor: string;
  watchOut: string;
  /** Amazon India search text. */
  query: string;
}

export const PURIFIER_PICKS: PurifierPick[] = [
  {
    id: 'honeywell-air-touch-v1',
    name: 'Honeywell Air Touch V1',
    cadrM3h: 152,
    filter: 'H13 HEPA with activated carbon',
    price: 'about ₹5,000',
    bestFor: 'A small bedroom, study or a child’s room on a tight budget.',
    watchOut: 'Too small for a full-size master bedroom on Severe days.',
    query: 'Honeywell Air Touch V1 air purifier',
  },
  {
    id: 'philips-ac0920',
    name: 'Philips AC0920',
    cadrM3h: 250,
    filter: 'Philips NanoProtect HEPA',
    price: 'about ₹8,000 to ₹10,000',
    bestFor: 'A typical 12×14 ft bedroom. Quiet enough to run all night.',
    watchOut: 'Philips does not state an H13 grade, and it has no carbon layer for smells.',
    query: 'Philips AC0920 air purifier',
  },
  {
    id: 'xiaomi-4-lite',
    name: 'Xiaomi Smart Air Purifier 4 Lite',
    cadrM3h: 360,
    filter: 'True HEPA with activated carbon',
    price: 'about ₹11,500',
    bestFor: 'A large bedroom or a small living room, with app control.',
    watchOut: 'Check the price of its replacement filter first. You will need one about once a year.',
    query: 'Xiaomi Smart Air Purifier 4 Lite',
  },
  {
    id: 'cuckoo-respure',
    name: 'Cuckoo Respure',
    cadrM3h: 408,
    filter: 'H13 HEPA with activated carbon',
    price: 'about ₹13,000 to ₹16,000',
    bestFor: 'A living room or an open bedroom-and-study, for the most air per rupee here.',
    watchOut: 'Check that the brand has a service centre in your city before you buy.',
    query: 'Cuckoo Respure air purifier',
  },
];

export interface ShopItem {
  label: string;
  note: string;
  query: string;
}

export const MASK_PICKS: ShopItem[] = [
  {
    label: 'Venus V-4400 N95',
    note: 'NIOSH N95, about ₹90 a mask. Fits most adult faces well with the nose clip pinched.',
    query: 'Venus V-4400 N95 mask',
  },
  {
    label: 'Any N95 or FFP2 marked NIOSH or BIS IS 9473',
    note: 'Check the print on the mask itself. "N95-type" or "5-layer" without a standard is not the same.',
    query: 'NIOSH N95 mask',
  },
];

export const EXTRA_PICKS: ShopItem[] = [
  {
    label: 'Replacement HEPA filters',
    note: 'Search with your purifier’s exact model number. Most need one a year with Delhi winters.',
    query: 'air purifier replacement HEPA filter',
  },
  {
    label: 'PM2.5 indoor air monitor',
    note: 'Optional. Shows whether your purifier is keeping the room clean.',
    query: 'PM2.5 indoor air quality monitor',
  },
];

export interface RunAdvice {
  categoryId: 'good' | 'satisfactory' | 'moderate' | 'poor' | 'very_poor' | 'severe';
  range: string;
  purifier: string;
  mask: string;
}

/** When to run a purifier and wear a mask, by Indian NAQI band. */
export const RUN_ADVICE: RunAdvice[] = [
  {
    categoryId: 'good',
    range: '0 to 50',
    purifier: 'Not needed. Open the windows and let the house air out.',
    mask: 'Not needed.',
  },
  {
    categoryId: 'satisfactory',
    range: '51 to 100',
    purifier: 'Optional. Worth it at night for anyone with asthma.',
    mask: 'Not needed.',
  },
  {
    categoryId: 'moderate',
    range: '101 to 200',
    purifier: 'Run it in the bedroom at night, on auto or medium.',
    mask: 'For children, older people and anyone with asthma or heart disease on long trips outdoors.',
  },
  {
    categoryId: 'poor',
    range: '201 to 300',
    purifier: 'Keep windows shut. Run it all day in the rooms you use, on medium or high.',
    mask: 'N95 for commutes, walks and any time outside longer than a few minutes.',
  },
  {
    categoryId: 'very_poor',
    range: '301 to 400',
    purifier: 'Run it on high with doors shut. One per bedroom if you can.',
    mask: 'N95 whenever you are outside. Skip outdoor exercise.',
  },
  {
    categoryId: 'severe',
    range: '401 to 500',
    purifier: 'High, all day, doors and windows shut. Sleep in the room with the purifier.',
    mask: 'N95 outside, and keep time outdoors short.',
  },
];
