import { HomeClient } from './HomeClient';
import { CityDirectory } from '@/components/CityDirectory';
import { getLatestData } from '@/lib/server/live';
import { compactResponse } from '@/lib/aqi/compact';

/**
 * Rendered per request with the current feed window's readings, so visitors and search engines get
 * real numbers in the HTML. If the feed is slow, the page falls back to loading them in the browser.
 */
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export default async function HomePage() {
  const data = await getLatestData();
  return <HomeClient initialCompact={data ? compactResponse(data) : null} directory={<CityDirectory />} />;
}
