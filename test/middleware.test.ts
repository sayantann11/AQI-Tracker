import { describe, it, expect } from 'vitest';
import { redirectTarget } from '../src/middleware';

describe('Render copy redirect', () => {
  it('sends onrender.com pages to the same path on airscope.online', () => {
    expect(redirectTarget('aqi-tracker-lzkp.onrender.com', '/delhi/saket', '?x=1')).toBe('https://airscope.online/delhi/saket?x=1');
    expect(redirectTarget('AQI-TRACKER-LZKP.ONRENDER.COM:443', '/robots.txt', '')).toBe('https://airscope.online/robots.txt');
  });
  it('leaves Render health checks and the real domain alone', () => {
    expect(redirectTarget('aqi-tracker-lzkp.onrender.com', '/api/health', '')).toBeNull();
    expect(redirectTarget('airscope.online', '/delhi', '')).toBeNull();
    expect(redirectTarget('aqi-tracker.vercel.app', '/', '')).toBeNull();
    expect(redirectTarget(null, '/', '')).toBeNull();
  });
});
