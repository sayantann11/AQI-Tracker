import type { GrapStage } from '@/config/grap';

/**
 * Rules that apply in Delhi every winter by the Delhi government's own order, whatever the GRAP stage.
 * Source: Department of Environment notification 10(39)/ENV/2021 of 23 June 2026, under the Environment (Protection) Act.
 */
export const WINTER_RULES_CHECKED = '2026-12-23';

export const RULE_SOURCES = [
  {
    label: 'Government of India (PIB): vehicles registered outside Delhi and below BS-VI barred from 1 November, except CNG and electric',
    url: 'https://www.pib.gov.in/PressReleaseIframePage.aspx?PRID=2315941&reg=48&lang=2',
  },
  {
    label: 'Delhi Traffic Police: the bar covers BS-IV petrol cars with a valid PUC, and journeys passing through',
    url: 'https://x.com/dtptraffic/status/2124847003607908530',
  },
  {
    label: 'CAQM (PIB): Stage III limits on BS-III petrol and BS-IV diesel cars, and the districts they cover',
    url: 'https://www.pib.gov.in/PressReleasePage.aspx?PRID=2316597&reg=48&lang=2',
  },
  {
    label: 'Deccan Herald: Supreme Court order of 17 December 2025 on old vehicles',
    url: 'https://www.deccanherald.com/india/supreme-court-allows-delhi-govt-to-act-against-old-vehicles-which-are-not-bs-iv-compliant-3834395',
  },
];

/** Today's date in India, YYYY-MM-DD */
export const istToday = (now = new Date()) => new Date(now.getTime() + 5.5 * 3600_000).toISOString().slice(0, 10);

/** Both run every year between these days (MM-DD), across New Year. */
const inWinterSpan = (ymd: string, from: string, to: string) => ymd.slice(5) >= from || ymd.slice(5) <= to;
export const outsideBanOn = (ymd: string) => inWinterSpan(ymd, '11-01', '01-31');
export const constructionBanOn = (ymd: string) => inWinterSpan(ymd, '12-10', '01-20');

export type Bs = 'BS6' | 'BS4' | 'BS3';
export type Fuel = 'petrol' | 'diesel' | 'cng' | 'electric';
export type Kind = 'car' | 'bike';
export type Registered = 'delhi' | 'outside';
/** `ncr`: Gurugram, Faridabad, Ghaziabad, Noida and Greater Noida, and Sonipat */
export type Place = 'delhi' | 'ncr';

export interface Vehicle {
  kind: Kind;
  fuel: Fuel;
  bs: Bs;
  registered: Registered;
  place: Place;
}

export interface Verdict {
  answer: 'yes' | 'no' | 'depends';
  reason: string;
}

const stageBarsCars = (stage: GrapStage | null) => stage === 'III' || stage === 'IV';

/** Whether a private car or two-wheeler may be driven, by the rules in force on `ymd` (IST). */
export function vehicleVerdict(v: Vehicle, stage: GrapStage | null, ymd: string): Verdict {
  if (v.fuel === 'electric') return { answer: 'yes', reason: 'Electric vehicles are exempt from the winter and GRAP limits.' };
  if (v.fuel === 'cng') return { answer: 'yes', reason: 'CNG vehicles are exempt from the winter entry ban, and the GRAP limits cover only petrol and diesel cars. The age limit can still apply to BS3 or older ones over 15 years.' };
  if (v.bs === 'BS6') return { answer: 'yes', reason: 'BS6 vehicles are allowed at every GRAP stage, wherever they are registered.' };

  if (v.place === 'delhi' && v.registered === 'outside' && outsideBanOn(ymd)) {
    return {
      answer: 'no',
      reason:
        `Petrol and diesel vehicles registered outside Delhi must be BS6 to enter from 1 November to 31 January, even to pass through.` +
        (v.kind === 'bike' ? ' The order says "all vehicles", and we found no exemption for bikes or scooters.' : ''),
    };
  }
  const limited = v.kind === 'car' && (v.fuel === 'diesel' || v.bs === 'BS3');
  if (limited && stageBarsCars(stage)) {
    return { answer: 'no', reason: `GRAP Stage ${stage} is in force. It bars BS3 petrol and BS4 diesel cars in Delhi, Gurugram, Faridabad, Ghaziabad, Noida, Greater Noida and Sonipat.` };
  }
  const later = limited ? ' It would be barred if GRAP reaches Stage III.' : '';
  if (v.bs === 'BS3') {
    const age = v.fuel === 'diesel' ? 10 : 15;
    return {
      answer: 'depends',
      reason: `Only if it is under ${age} years old. Older BS3 ${v.fuel} vehicles count as end-of-life in Delhi NCR and can be impounded.${later}`,
    };
  }
  return {
    answer: 'yes',
    reason: v.kind === 'bike'
      ? 'The GRAP limits on older vehicles cover cars, not two-wheelers.'
      : `${stage ? `GRAP Stage ${stage} does` : 'The current rules do'} not bar it.${later}`,
  };
}
