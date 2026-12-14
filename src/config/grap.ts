/**
 * The GRAP stage in force across Delhi NCR, as ordered by CAQM's GRAP Sub-Committee.
 *
 * CAQM publishes stage changes only as scanned PDF orders (plus a PIB press release), so the site
 * cannot read the stage automatically. Update this object by hand whenever CAQM invokes or revokes
 * a stage, then deploy:
 *   - stage:     the highest stage in force ('I' to 'IV'), or null when CAQM has revoked every stage
 *   - changedOn: the date (IST, YYYY-MM-DD) the latest order took effect
 *   - change:    one sentence on what that order did
 *   - sourceUrl: the CAQM order or PIB release for that change
 *   - checkedOn: the date you last checked CAQM and found no newer order (update this on every check)
 *
 * The live AQI on /grap is shown separately and labelled as indicative; it never changes this value.
 */
export type GrapStage = 'I' | 'II' | 'III' | 'IV';

export interface GrapStatus {
  stage: GrapStage | null;
  changedOn: string;
  change: string;
  sourceUrl: string;
  checkedOn: string;
}

export const GRAP_STATUS: GrapStatus = {
  stage: 'II',
  changedOn: '2026-11-17',
  change: 'CAQM revoked Stage III as the AQI improved. Stage I and Stage II actions stay in force across NCR.',
  sourceUrl: 'https://www.pib.gov.in/PressReleseDetailm.aspx?PRID=2337619&reg=48&lang=2',
  checkedOn: '2026-12-14',
};
