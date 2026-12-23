import { describe, expect, it } from 'vitest';
import { GET } from '../src/app/feed.xml/route';
import { siteUpdates } from '../src/lib/updates';
import { sitePages } from '../src/lib/site-pages';

describe('feed.xml', () => {
  it('lists real pages, newest first', () => {
    const urls = new Set(sitePages().map((p) => p.url));
    const updates = siteUpdates();
    for (const u of updates) expect(urls.has(`https://airscope.online${u.path}`), u.path).toBe(true);
    expect(updates.map((u) => u.updated)).toEqual([...updates.map((u) => u.updated)].sort().reverse());
  });

  it('is an Atom feed that names its hub and itself', async () => {
    const res = GET();
    const xml = await res.text();
    expect(res.headers.get('Content-Type')).toContain('application/atom+xml');
    expect(xml).toContain('<link rel="hub" href="https://pubsubhubbub.appspot.com/"/>');
    expect(xml).toContain('<link rel="self" type="application/atom+xml" href="https://airscope.online/feed.xml"/>');
    expect(xml.match(/<entry>/g)).toHaveLength(siteUpdates().length);
    expect(xml).not.toMatch(/&(?!amp;|lt;|gt;|quot;)/);
  });
});
