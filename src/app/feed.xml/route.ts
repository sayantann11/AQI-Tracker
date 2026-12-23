import { getSiteUrl, SITE_NAME } from '@/lib/site';
import { istMidnight } from '@/lib/page-dates';
import { siteUpdates } from '@/lib/updates';

export const dynamic = 'force-static';

/** Google's hub. Search engines and feed readers that subscribe there hear about a change within minutes. */
const WEBSUB_HUB = 'https://pubsubhubbub.appspot.com/';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Atom feed of new and changed pages. */
export function GET() {
  const site = getSiteUrl();
  const updates = siteUpdates();
  const entries = updates.map(
    (u) => `  <entry>
    <title>${esc(u.title)}</title>
    <link href="${site}${u.path}"/>
    <id>${site}${u.path}</id>
    <updated>${istMidnight(u.updated)}</updated>
    <summary>${esc(u.summary)}</summary>
  </entry>`
  );
  const xml = `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <title>${esc(SITE_NAME)}: new and updated pages</title>
  <link href="${site}/"/>
  <link rel="self" type="application/atom+xml" href="${site}/feed.xml"/>
  <link rel="hub" href="${WEBSUB_HUB}"/>
  <id>${site}/feed.xml</id>
  <updated>${istMidnight(updates[0].updated)}</updated>
  <author><name>${esc(SITE_NAME)}</name></author>
${entries.join('\n')}
</feed>
`;
  return new Response(xml, {
    headers: {
      'Content-Type': 'application/atom+xml; charset=utf-8',
      Link: `<${WEBSUB_HUB}>; rel="hub", <${site}/feed.xml>; rel="self"`,
    },
  });
}
