import type { GrapStage, GrapStatus } from '@/config/grap';
import { constructionBanOn, outsideBanOn } from './winter-rules';

/**
 * Plain-language summary of CAQM's GRAP schedule for Delhi NCR: the schedule revised on 21 Nov 2025,
 * with the changes CAQM announced on 29 Sep 2026 (revised schedule approved at its 30th meeting).
 * It is a reader's summary, not the legal text: the page links to CAQM for the orders themselves.
 * Actions are cumulative: a higher stage keeps every action of the stages below it.
 */
export const CAQM_URL = 'https://caqm.nic.in';
export const REVISION_2026_URL = 'https://www.pib.gov.in/PressReleseDetailm.aspx?PRID=2316597&reg=48&lang=2';

export interface StageInfo {
  stage: GrapStage;
  name: string;
  /** AQI range CAQM uses for the stage */
  range: string;
  min: number;
  max: number | null;
  actions: string[];
}

export const GRAP_STAGES: StageInfo[] = [
  {
    stage: 'I',
    name: 'Poor',
    range: 'AQI 201 to 300',
    min: 201,
    max: 300,
    actions: [
      'Dust control rules are enforced at construction and demolition sites. Projects on plots of 500 sq m or more must be registered on the state dust portal.',
      'Construction material and waste must be covered on site and carried only in covered vehicles.',
      'Open burning of biomass and garbage is banned, and so is coal or firewood in tandoors at hotels, restaurants and dhabas.',
      'Traffic police check PUC certificates strictly, and vehicles giving off visible smoke can be impounded or fined.',
      'Trucks not bound for Delhi are diverted to the Eastern and Western Peripheral Expressways.',
      'Inter-state buses from NCR states can enter Delhi only if they are electric, CNG or BS-VI diesel. The 2026 revision moved this rule from Stage II to Stage I.',
      'Firecracker bans are enforced, and diesel generators may not be used as a regular power source.',
      'Public transport runs more buses and metro trips, and offices are encouraged to run shared commutes.',
    ],
  },
  {
    stage: 'II',
    name: 'Very Poor',
    range: 'AQI 301 to 400',
    min: 301,
    max: 400,
    actions: [
      'Major roads get daily mechanised sweeping and water sprinkling with dust suppressants, before peak traffic where possible.',
      'Construction sites face more dust inspections, and pollution hotspots get targeted action.',
      'Parking fees go up to discourage private cars.',
      'Government offices and municipal bodies in Delhi, Gurugram, Faridabad, Ghaziabad and Gautam Buddh Nagar can stagger their working hours.',
      'Resident welfare associations give electric heaters to guards and other staff so they do not burn wood or waste.',
    ],
  },
  {
    stage: 'III',
    name: 'Severe',
    range: 'AQI 401 to 450',
    min: 401,
    max: 450,
    actions: [
      'Dust-raising construction work stops across NCR, including excavation, piling, demolition, brickwork, open-trench work and road building. Less-polluting work can continue under the dust rules.',
      'Railway, metro, airport, bus terminal, defence, hospital, sanitation, water supply and linear public projects such as highways and flyovers are exempt from that stop.',
      'Stone crushers and mining shut across NCR.',
      'BS-III petrol and BS-IV diesel cars (light motor vehicles) are restricted in Delhi, Gurugram, Faridabad, Ghaziabad, Gautam Buddh Nagar and, from the 2026 revision, Sonipat. Vehicles adapted for people with disabilities are exempt.',
      'Diesel BS-IV and older medium goods vehicles registered in Delhi are restricted, and diesel BS-IV and older light and medium goods vehicles from outside Delhi cannot enter. The 2026 revision removed the exemption these vehicles had for carrying essential goods.',
      'Schools in Delhi and the four NCR districts run hybrid classes up to Class V, and parents can choose online classes.',
      'Delhi and the NCR states decide whether public, municipal and private offices work at 50% strength with the rest working from home. The Centre decides for its own staff.',
    ],
  },
  {
    stage: 'IV',
    name: 'Severe+',
    range: 'AQI above 450',
    min: 451,
    max: null,
    actions: [
      'Trucks cannot enter Delhi unless they run on LNG, CNG or electricity or are BS-VI diesel.',
      'Delhi-registered diesel BS-IV and older heavy goods vehicles are banned.',
      'Construction on linear public projects such as highways, roads, flyovers, power lines and pipelines also stops.',
      'Schools in Delhi and the four NCR districts also run hybrid classes for Classes VI to IX and XI.',
      'States may close colleges and non-emergency commercial activity and bring in odd-even rules for vehicles.',
    ],
  },
];

const ORDER: GrapStage[] = ['I', 'II', 'III', 'IV'];

export function stageInfo(stage: GrapStage): StageInfo {
  return GRAP_STAGES.find((s) => s.stage === stage)!;
}

/** Stages whose actions apply when `stage` is in force (cumulative), lowest first. */
export function stagesInForce(stage: GrapStage | null): StageInfo[] {
  if (!stage) return [];
  return GRAP_STAGES.slice(0, ORDER.indexOf(stage) + 1);
}

/**
 * The stage range an AQI value falls in, by CAQM's thresholds. Indicative only: CAQM orders the
 * stage itself, using the CPCB daily bulletin and forecasts, and can act before a threshold is crossed.
 */
export function indicativeStage(aqi: number | null | undefined): GrapStage | null {
  if (aqi == null || !Number.isFinite(aqi) || aqi <= 200) return null;
  if (aqi <= 300) return 'I';
  if (aqi <= 400) return 'II';
  if (aqi <= 450) return 'III';
  return 'IV';
}

/** -1 when a is lower than b, 0 when equal, 1 when higher (null = no stage). */
export function compareStages(a: GrapStage | null, b: GrapStage | null): number {
  const ia = a ? ORDER.indexOf(a) : -1;
  const ib = b ? ORDER.indexOf(b) : -1;
  return Math.sign(ia - ib);
}

export interface GlanceItem {
  topic: string;
  answer: string;
}

/**
 * Short answers to the questions people search for, for the stage in force. With a date (IST, YYYY-MM-DD) they
 * also cover the Delhi government's own winter order, which applies on top of any stage.
 */
export function atAGlance(stage: GrapStage | null, ymd?: string): GlanceItem[] {
  const i = stage ? ORDER.indexOf(stage) : -1;
  const items = stageGlance(i);
  if (!ymd) return items;
  const add = (topic: string, text: string) => {
    const item = items.find((x) => x.topic === topic)!;
    item.answer = `${text} ${item.answer}`;
  };
  if (constructionBanOn(ymd)) {
    add('Construction', 'In Delhi: all construction and demolition is banned from 10 December to 20 January by a separate Delhi government order, except essential public and emergency work. GRAP rule for NCR:');
  }
  if (outsideBanOn(ymd)) {
    add('Cars', 'Petrol and diesel vehicles registered outside Delhi cannot enter Delhi until 31 January unless they are BS6. GRAP rule:');
    add('Offices', 'Delhi’s winter order limits attendance to 50% in government and private offices, except essential services. GRAP rule:');
  }
  return items;
}

function stageGlance(i: number): GlanceItem[] {
  return [
    {
      topic: 'Schools',
      answer:
        i >= 3
          ? 'Hybrid classes up to Class IX and for Class XI in Delhi and the four NCR districts. Parents can choose online.'
          : i >= 2
            ? 'Hybrid classes up to Class V in Delhi and the four NCR districts. Parents can choose online.'
            : 'No GRAP rule on schools. School measures start at Stage III.',
    },
    {
      topic: 'Construction',
      answer:
        i >= 3
          ? 'Dust-raising work is stopped, and linear public projects such as highways and flyovers stop too.'
          : i >= 2
            ? 'Dust-raising work such as excavation, demolition and brickwork is stopped, with exemptions for essential public projects.'
            : i >= 0
              ? 'Allowed, with dust control rules enforced.'
              : 'Allowed. No GRAP stage is in force.',
    },
    {
      topic: 'Cars',
      answer:
        i >= 2
          ? 'BS-III petrol and BS-IV diesel cars are restricted in Delhi, Gurugram, Faridabad, Ghaziabad, Gautam Buddh Nagar and Sonipat.'
          : i >= 0
            ? 'No ban on BS-III petrol or BS-IV diesel cars yet. PUC checks are strict. Car curbs start at Stage III.'
            : 'No GRAP vehicle restrictions.',
    },
    {
      topic: 'Trucks',
      answer:
        i >= 3
          ? 'Only LNG, CNG, electric and BS-VI diesel trucks can enter Delhi.'
          : i >= 2
            ? 'Diesel BS-IV and older light and medium goods vehicles from outside Delhi cannot enter.'
            : i >= 0
              ? 'Trucks not bound for Delhi are diverted to the peripheral expressways.'
              : 'No GRAP truck restrictions.',
    },
    {
      topic: 'Offices',
      answer:
        i >= 2
          ? 'Delhi and NCR states decide whether offices work at 50% strength with the rest from home.'
          : i >= 1
            ? 'Government offices in Delhi and four NCR districts can stagger their hours. No work-from-home rule.'
            : 'No GRAP rule on offices.',
    },
    {
      topic: 'Odd-even',
      answer:
        i >= 3
          ? 'Not automatic. States may bring it in as an emergency step at Stage IV.'
          : 'Not in force. It is only an option states can consider at Stage IV.',
    },
  ];
}

/** Formats a YYYY-MM-DD date (IST) as "17 Nov 2026". */
export function formatIstDate(ymd: string): string {
  const d = new Date(`${ymd}T00:00:00+05:30`);
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' });
}

/** The later of the change date and the check date, for dateModified. */
export function lastReviewed(status: GrapStatus): string {
  return status.checkedOn > status.changedOn ? status.checkedOn : status.changedOn;
}
