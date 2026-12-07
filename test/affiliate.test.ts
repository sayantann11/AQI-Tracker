import { describe, it, expect } from 'vitest';
import { PURIFIER_LINKS, amazonSearchUrl, AMAZON_TAG } from '../src/lib/affiliate';

describe('affiliate links', () => {
  it('always carry the associate tag on amazon.in', () => {
    for (const l of PURIFIER_LINKS) {
      const u = new URL(amazonSearchUrl(l.query));
      expect(u.hostname).toBe('www.amazon.in');
      expect(u.searchParams.get('tag')).toBe(AMAZON_TAG);
    }
  });
});
