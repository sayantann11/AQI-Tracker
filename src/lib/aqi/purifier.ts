/**
 * Air purifier sizing. Pure functions so they can be tested and used on the client.
 *
 * CADR (clean air delivery rate) is how much filtered air a purifier delivers per hour.
 * Required CADR = room volume x air changes per hour (ACH). The common AHAM "2/3 rule"
 * (CADR in CFM >= 2/3 of floor area in sq ft, 8 ft ceiling) works out to about 5 ACH,
 * which is also what most indoor-air guidance suggests for polluted cities.
 *
 * The indoor estimate is a steady-state single-room mass balance:
 *   C_in = C_out * P * a / (a + k + ACH_purifier)
 * a = outdoor air exchange (closed windows ~0.5-1 per hour in Indian homes),
 * P = fraction of outdoor particles that get in (~0.8), k = particles settling (~0.2 per hour).
 */

export const M3H_PER_CFM = 1.699;
export const FT_PER_M = 3.28084;

export type Unit = 'ft' | 'm';

export interface PurifierInput {
  length: number;
  width: number;
  height: number;
  unit: Unit;
  /** Outdoor PM2.5 in µg/m³. */
  outdoorPm25: number;
  /** Purifier air changes per hour you want. */
  targetAch: number;
  /** Outdoor air exchange with windows closed, per hour. */
  infiltrationAch?: number;
}

export interface PurifierResult {
  areaSqFt: number;
  areaSqM: number;
  volumeM3: number;
  cadrM3h: number;
  cadrCfm: number;
  indoorPm25: number;
  indoorWithoutPurifier: number;
  /** Minutes to filter the room's air 5 times. */
  minutesFor5Changes: number;
}

const PENETRATION = 0.8;
const DEPOSITION = 0.2;

/** Air changes per hour to aim for, based on how bad the outdoor air is (Indian NAQI). */
export function suggestedAch(aqi: number | null | undefined): number {
  if (aqi == null || !Number.isFinite(aqi)) return 5;
  if (aqi <= 100) return 3;
  if (aqi <= 200) return 4;
  if (aqi <= 300) return 5;
  return 6;
}

export function indoorPm25(outdoor: number, purifierAch: number, infiltrationAch = 0.7): number {
  const a = Math.max(0, infiltrationAch);
  const denom = a + DEPOSITION + Math.max(0, purifierAch);
  return denom > 0 ? (Math.max(0, outdoor) * PENETRATION * a) / denom : 0;
}

export function sizePurifier(input: PurifierInput): PurifierResult | null {
  const { length, width, height, unit, outdoorPm25, targetAch } = input;
  if (![length, width, height, targetAch].every((v) => Number.isFinite(v) && v > 0)) return null;
  const toM = unit === 'ft' ? 1 / FT_PER_M : 1;
  const l = length * toM;
  const w = width * toM;
  const h = height * toM;
  const areaSqM = l * w;
  const volumeM3 = areaSqM * h;
  const cadrM3h = volumeM3 * targetAch;
  const infiltration = input.infiltrationAch ?? 0.7;
  return {
    areaSqM,
    areaSqFt: areaSqM * FT_PER_M * FT_PER_M,
    volumeM3,
    cadrM3h,
    cadrCfm: cadrM3h / M3H_PER_CFM,
    indoorPm25: indoorPm25(outdoorPm25, targetAch, infiltration),
    indoorWithoutPurifier: indoorPm25(outdoorPm25, 0, infiltration),
    minutesFor5Changes: (5 / targetAch) * 60,
  };
}
