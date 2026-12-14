import { describe, it, expect } from 'vitest';
import { feedWindow, FEED_WINDOW_MS } from '../src/lib/aqi/feed-window';

describe('feedWindow', () => {
  const start = Date.parse('2026-12-14T05:30:00Z');
  it('stays the same inside one 10-minute window', () => {
    expect(feedWindow(start)).toBe(feedWindow(start + FEED_WINDOW_MS - 1));
  });
  it('changes when the next window starts', () => {
    expect(feedWindow(start)).not.toBe(feedWindow(start + FEED_WINDOW_MS));
  });
});
