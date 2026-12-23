import { createElement } from 'react';
import { ImageResponse } from 'next/og';
import { describe, expect, it } from 'vitest';
import { cacheFor } from '../src/lib/server/card-cache';

describe('share card caching', () => {
  it('replaces the one-year default of next/og', () => {
    const card = new ImageResponse(createElement('div'), { headers: cacheFor('public, s-maxage=300') });
    expect(card.headers.get('cache-control')).toBe('public, s-maxage=300');
  });
});
