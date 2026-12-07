import { describe, it, expect } from 'vitest';
import { getAdvisory } from '../src/lib/aqi/advisory';

describe('getAdvisory', () => {
  it('stays hidden at Moderate or better', () => {
    expect(getAdvisory(null)).toBeNull();
    expect(getAdvisory(150)).toBeNull();
    expect(getAdvisory(200)).toBeNull();
  });
  it('maps AQI to the CAQM GRAP ranges', () => {
    expect(getAdvisory(201)?.grapStage).toBe('I');
    expect(getAdvisory(300)?.grapStage).toBe('I');
    expect(getAdvisory(301)?.grapStage).toBe('II');
    expect(getAdvisory(400)?.grapStage).toBe('II');
    expect(getAdvisory(401)?.grapStage).toBe('III');
    expect(getAdvisory(450)?.grapStage).toBe('III');
    expect(getAdvisory(451)?.grapStage).toBe('IV');
  });
});
