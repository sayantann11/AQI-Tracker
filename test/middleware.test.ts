import { describe, it, expect } from 'vitest';
import { oldStationLink, redirectTarget } from '../src/middleware';
import { homeStationHref, readHomeChoice } from '../src/lib/home-link';

describe('copies of the site on other hosts', () => {
  it('sends onrender.com pages to the same path on airscope.online', () => {
    expect(redirectTarget('aqi-tracker-lzkp.onrender.com', '/delhi/saket', '?x=1')).toBe('https://airscope.online/delhi/saket?x=1');
    expect(redirectTarget('AQI-TRACKER-LZKP.ONRENDER.COM:443', '/robots.txt', '')).toBe('https://airscope.online/robots.txt');
  });
  it('sends the production vercel.app names there too, but keeps previews open', () => {
    expect(redirectTarget('aqi-tracker-steel.vercel.app', '/grap', '', true)).toBe('https://airscope.online/grap');
    expect(redirectTarget('aqi-tracker-git-some-branch.vercel.app', '/grap', '', false)).toBeNull();
  });
  it('leaves health checks and the real domain alone', () => {
    expect(redirectTarget('aqi-tracker-lzkp.onrender.com', '/api/health', '')).toBeNull();
    expect(redirectTarget('airscope.online', '/delhi', '', true)).toBeNull();
    expect(redirectTarget(null, '/', '')).toBeNull();
  });
});

describe('station links to the homepage', () => {
  const old = (path: string) => {
    const u = new URL(path, 'https://airscope.online');
    return oldStationLink(u.pathname, u.searchParams);
  };
  it('sends the old query links to the station page', () => {
    expect(old('/?station=noida-sec62')).toBe('/noida/noida-sector-62');
    expect(old('/?station=delhi-ito&utm_source=x')).toBe('/delhi/ito');
  });
  it('keeps stations without a page on the dashboard', () => {
    expect(old('/?station=gr-noida-kp3')).toBe('/#station=gr-noida-kp3');
    expect(old('/?station=someone else')).toBe('/#station=someone+else');
  });
  it('touches nothing else', () => {
    expect(old('/')).toBeNull();
    expect(old('/delhi?station=delhi-ito')).toBeNull();
  });
  it('reads the choice back from either form', () => {
    const read = (path: string) => readHomeChoice(new URL(path, 'https://airscope.online'));
    expect(read(homeStationHref('delhi-ito'))).toEqual({ station: 'delhi-ito', loc: null });
    expect(read('/?loc=28.6,77.2,Saket')).toEqual({ station: null, loc: '28.6,77.2,Saket' });
    expect(read('/?station=old#loc=28.6%2C77.2%2CSaket')).toEqual({ station: null, loc: '28.6,77.2,Saket' });
    expect(read('/#live-aqi')).toEqual({ station: null, loc: null });
  });
});
