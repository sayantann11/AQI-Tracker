import { describe, it, expect } from 'vitest';
import { GRAP_STATUS } from '../src/config/grap';
import {
  GRAP_STAGES,
  atAGlance,
  compareStages,
  formatIstDate,
  indicativeStage,
  lastReviewed,
  stagesInForce,
} from '../src/lib/grap/schedule';
import { getAdvisory } from '../src/lib/aqi/advisory';
import sitemap from '../src/app/sitemap';

describe('GRAP schedule', () => {
  it('maps AQI to the CAQM stage ranges', () => {
    expect(indicativeStage(null)).toBeNull();
    expect(indicativeStage(200)).toBeNull();
    expect(indicativeStage(201)).toBe('I');
    expect(indicativeStage(300)).toBe('I');
    expect(indicativeStage(301)).toBe('II');
    expect(indicativeStage(400)).toBe('II');
    expect(indicativeStage(401)).toBe('III');
    expect(indicativeStage(450)).toBe('III');
    expect(indicativeStage(451)).toBe('IV');
  });

  it('agrees with the site-wide advisory banner', () => {
    for (const aqi of [150, 201, 300, 301, 400, 401, 450, 451, 600]) {
      expect(indicativeStage(aqi)).toBe(getAdvisory(aqi)?.grapStage ?? null);
    }
  });

  it('keeps every lower stage in force (actions are cumulative)', () => {
    expect(stagesInForce(null)).toEqual([]);
    expect(stagesInForce('II').map((s) => s.stage)).toEqual(['I', 'II']);
    expect(stagesInForce('IV').map((s) => s.stage)).toEqual(['I', 'II', 'III', 'IV']);
  });

  it('compares stages', () => {
    expect(compareStages('III', 'II')).toBe(1);
    expect(compareStages('II', 'II')).toBe(0);
    expect(compareStages(null, 'I')).toBe(-1);
  });

  it('lists schools under GRAP only from Stage III', () => {
    const schools = (s: Parameters<typeof atAGlance>[0]) => atAGlance(s).find((g) => g.topic === 'Schools')!.answer;
    expect(schools('II')).toMatch(/start at Stage III/);
    expect(schools('III')).toMatch(/Class V/);
    expect(schools('IV')).toMatch(/Class IX/);
  });

  it('has actions and contiguous ranges for every stage', () => {
    expect(GRAP_STAGES.map((s) => s.stage)).toEqual(['I', 'II', 'III', 'IV']);
    for (let i = 1; i < GRAP_STAGES.length; i++) expect(GRAP_STAGES[i].min).toBe(GRAP_STAGES[i - 1].max! + 1);
    for (const s of GRAP_STAGES) expect(s.actions.length).toBeGreaterThan(0);
  });
});

describe('GRAP status config', () => {
  it('uses valid dates and an https source', () => {
    for (const d of [GRAP_STATUS.changedOn, GRAP_STATUS.checkedOn]) {
      expect(d).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(Number.isNaN(Date.parse(d))).toBe(false);
    }
    expect(GRAP_STATUS.checkedOn >= GRAP_STATUS.changedOn).toBe(true);
    expect(GRAP_STATUS.sourceUrl).toMatch(/^https:\/\//);
  });

  it('formats dates in IST', () => {
    expect(formatIstDate('2026-11-17')).toMatch(/17 Nov 2026/);
  });

  it('puts the GRAP page in the sitemap with its review date', () => {
    const e = sitemap().find((x) => x.url === 'https://airscope.online/grap');
    expect(e).toBeDefined();
    expect(new Date(e!.lastModified!).toISOString().slice(0, 10)).toBe(
      new Date(`${lastReviewed(GRAP_STATUS)}T00:00:00+05:30`).toISOString().slice(0, 10)
    );
  });
});
