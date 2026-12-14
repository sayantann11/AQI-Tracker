import { HomeClient } from './HomeClient';
import { getLatestData } from '@/lib/server/live';

/**
 * Rendered per request with the current feed window's readings, so visitors and search engines get
 * real numbers in the HTML. If the feed is slow, the page falls back to loading them in the browser.
 */
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export default async function HomePage() {
  const initialData = await getLatestData();
  return <HomeClient initialData={initialData} />;
}
