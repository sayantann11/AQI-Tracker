/**
 * Real first-publish and last-edit dates (IST) of the pages written by hand, used in their structured data
 * and in the sitemap. Google only trusts sitemap dates that match the page, so change `updated` when the
 * text changes, and only then.
 */
export const PAGE_DATES = {
  'learn/what-is-aqi': { published: '2026-11-10', updated: '2026-11-14' },
  'learn/pm25-vs-pm10': { published: '2026-11-10', updated: '2026-11-14' },
  'learn/indian-aqi-categories': { published: '2026-11-10', updated: '2026-12-14' },
  'learn/how-aqi-is-calculated': { published: '2026-11-10', updated: '2026-11-14' },
  'learn/air-pollution-health-effects': { published: '2026-11-10', updated: '2026-11-14' },
  'learn/how-to-read-aqi': { published: '2026-11-10', updated: '2026-11-14' },
  'learn/delhi-pollution-guide': { published: '2026-11-10', updated: '2026-11-14' },
  about: { published: '2026-11-14', updated: '2026-12-22' },
  contact: { published: '2026-11-14', updated: '2026-11-14' },
  privacy: { published: '2026-11-14', updated: '2026-11-14' },
  terms: { published: '2026-11-14', updated: '2026-11-14' },
  disclaimer: { published: '2026-11-14', updated: '2026-11-14' },
  'aqi-to-cigarettes': { published: '2026-12-23', updated: '2026-12-23' },
  'cleanest-cities-in-india': { published: '2026-12-23', updated: '2026-12-23' },
  'what-time-is-aqi-lowest': { published: '2026-12-23', updated: '2026-12-23' },
  embed: { published: '2026-12-07', updated: '2026-12-07' },
  'air-purifier-calculator': { published: '2026-12-07', updated: '2026-12-07' },
} satisfies Record<string, { published: string; updated: string }>;

/** The day the city pages last got new hours-of-the-day averages */
export const CITY_HOURS_UPDATED = '2026-12-23';

/** The day each Delhi NCR station page last got new history */
export const STATION_HISTORY_UPDATED = '2026-12-23';

export type DatedPage = keyof typeof PAGE_DATES;

/** Midnight in India on a YYYY-MM-DD date */
export const istMidnight = (ymd: string) => `${ymd}T00:00:00+05:30`;

/** datePublished and dateModified for a page's structured data */
export const articleDates = (page: DatedPage) => ({
  datePublished: istMidnight(PAGE_DATES[page].published),
  dateModified: istMidnight(PAGE_DATES[page].updated),
});
