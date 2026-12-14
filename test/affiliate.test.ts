import { describe, it, expect } from 'vitest';
import { PURIFIER_LINKS, amazonSearchUrl, AMAZON_TAG } from '../src/lib/affiliate';

describe('affiliate links', () => {
  it('go to amazon.in and carry the associate tag only when one is set', () => {
    for (const l of PURIFIER_LINKS) {
      const u = new URL(amazonSearchUrl(l.query));
      expect(u.hostname).toBe('www.amazon.in');
      expect(u.searchParams.get('k')).toBe(l.query);
      expect(u.searchParams.get('tag')).toBe(AMAZON_TAG || null);
    }
  });
});
