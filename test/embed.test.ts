import { describe, it, expect } from 'vitest';
import { embedOptions, embedTargetPath } from '../src/lib/embed';

describe('embed targets', () => {
  it('maps cities, stations and areas to site paths', () => {
    expect(embedTargetPath('city', 'delhi')).toBe('/delhi');
    expect(embedTargetPath('city', 'mumbai')).toBe('/mumbai');
    expect(embedTargetPath('place', 'saket')).toBe('/delhi/saket');
    expect(embedTargetPath('place', 'worli')).toBe('/mumbai/worli');
    expect(embedTargetPath('station', 'delhi-anand-vihar')).toBe('/delhi/anand-vihar');
  });
  it('rejects unknown targets', () => {
    expect(embedTargetPath('city', 'atlantis')).toBeNull();
    expect(embedTargetPath('place', 'nowhere')).toBeNull();
    expect(embedTargetPath('bogus', 'delhi')).toBeNull();
  });
  it('every builder option resolves to a page', () => {
    const opts = embedOptions();
    expect(opts.length).toBeGreaterThan(80);
    for (const o of opts) expect(embedTargetPath(o.kind, o.id), `${o.kind}:${o.id}`).not.toBeNull();
    const keys = opts.map((o) => `${o.kind}:${o.id}`);
    expect(new Set(keys).size).toBe(keys.length);
  });
});
