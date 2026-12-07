/**
 * Short pollution advisory for the site-wide banner. Shown only when the air is Poor or worse
 * (Indian NAQI above 200). GRAP stage ranges follow CAQM's AQI thresholds; the actual stage in
 * force is ordered by CAQM, so the text says "range" and links to CAQM rather than claiming it.
 */
export type AdvisoryLevel = 'poor' | 'very_poor' | 'severe' | 'severe_plus';

export interface Advisory {
  level: AdvisoryLevel;
  headline: string;
  advice: string;
  grapStage: 'I' | 'II' | 'III' | 'IV';
}

export function getAdvisory(aqi: number | null | undefined): Advisory | null {
  if (aqi == null || !Number.isFinite(aqi) || aqi <= 200) return null;
  if (aqi <= 300) {
    return {
      level: 'poor',
      grapStage: 'I',
      headline: 'Poor air',
      advice: 'Sensitive groups should cut long outdoor exercise. Keep windows closed in the evening.',
    };
  }
  if (aqi <= 400) {
    return {
      level: 'very_poor',
      grapStage: 'II',
      headline: 'Very poor air',
      advice: 'Avoid outdoor exercise, wear an N95 outside, and run a purifier indoors.',
    };
  }
  if (aqi <= 450) {
    return {
      level: 'severe',
      grapStage: 'III',
      headline: 'Severe air',
      advice: 'Stay indoors where you can, keep children and elderly inside, and wear an N95 if you go out.',
    };
  }
  return {
    level: 'severe_plus',
    grapStage: 'IV',
    headline: 'Severe+ air emergency',
    advice: 'Health emergency levels. Stay indoors, keep windows shut, run purifiers on high and wear an N95 outside.',
  };
}
