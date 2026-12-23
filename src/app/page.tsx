import { HomeClient } from './HomeClient';
import { CityDirectory } from '@/components/CityDirectory';
import { IndiaNow } from '@/components/IndiaNow';
import { QuickAnswers } from '@/components/QuickAnswers';
import { getLatestData } from '@/lib/server/live';
import { getIndiaRanking } from '@/lib/server/cities';
import { compactResponse } from '@/lib/aqi/compact';

/**
 * Rendered per request with the current feed window's readings, so visitors and search engines get
 * real numbers in the HTML. If the feed is slow, the page falls back to loading them in the browser.
 */
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

/** The national list is an extra here; the page never waits long for it. */
const INDIA_TIMEOUT_MS = 6000;

export default async function HomePage() {
  const [data, india] = await Promise.all([
    getLatestData(),
    Promise.race([getIndiaRanking(), new Promise<[]>((resolve) => setTimeout(() => resolve([]), INDIA_TIMEOUT_MS))]).catch(() => []),
  ]);
  return (
    <HomeClient
      initialCompact={data ? compactResponse(data) : null}
      india={<IndiaNow rows={india} />}
      quickAnswers={<QuickAnswers />}
      directory={<CityDirectory />}
    />
  );
}
