import type { MetadataRoute } from 'next';
import { sitePages } from '@/lib/site-pages';

/** The pages we most want in Google. Everything else is in /sitemap-more.xml (see MAIN_CITIES). */
export default function sitemap(): MetadataRoute.Sitemap {
  return sitePages()
    .filter((p) => p.main)
    .map(({ main: _main, ...entry }) => entry);
}
