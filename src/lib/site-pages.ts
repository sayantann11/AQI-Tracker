import type { MetadataRoute } from 'next';
import { DELHI_NCR_STATIONS } from '@/lib/fixtures/delhi-stations';
import { hasStationNearby, localityPath, routedLocalities } from '@/lib/localities';
import { getSiteUrl } from '@/lib/site';
import { ALL_OTHER_CITIES, OTHER_CITY_BY_KEY, areaSlug } from '@/lib/fixtures/other-cities';
import { GRAP_STATUS } from '@/config/grap';
import { lastReviewed } from '@/lib/grap/schedule';
import { WINTER_RULES_CHECKED } from '@/lib/grap/winter-rules';
import { YEAR_CITIES, YEAR_META } from '@/lib/year-in-air';
import { GUIDE_REVIEWED } from '@/lib/purifier-guide';
import { PAGE_DATES, istMidnight, type DatedPage } from '@/lib/page-dates';
import { FORECAST_CITIES, MAIN_FORECAST_CITIES } from '@/lib/forecast-cities';

const updated = (page: DatedPage) => new Date(istMidnight(PAGE_DATES[page].updated));

/**
 * Cities whose pages go in the main sitemap: state capitals, cities of about a million people or more, and
 * places that are often in the news for bad air. Until 22 December 2026 Google opened only a few of our
 * pages a week, so the main sitemap asks for the pages most people search for. The rest are still linked
 * from /cities and listed in /sitemap-more.xml, which other search engines get through IndexNow.
 */
export const MAIN_CITIES = new Set(
  `agartala agra ahmedabad aizawl amaravati amritsar asansol aurangabad bareilly bathinda bhagalpur bhilai bhiwadi bhopal
  bhubaneswar bikaner byrnihat chandigarh coimbatore cuttack dehradun dhanbad durgapur gandhinagar gangtok gaya gorakhpur
  greater-noida guwahati gwalior hapur hisar howrah hubballi hyderabad indore jabalpur jaipur jalandhar jhansi jodhpur kalyan
  kanpur kohima kolhapur kota ludhiana manesar mathura meerut moradabad muzaffarnagar muzaffarpur mysuru nagpur nashik navi-mumbai
  panchkula panipat patiala pimpri-chinchwad prayagraj puducherry pune raipur rajkot rohtak rourkela shillong siliguri singrauli
  solapur sonipat srinagar surat thane thiruvananthapuram tirupati udaipur ujjain vadodara varanasi vijayawada visakhapatnam`.split(/\s+/)
);

export type SitePage = MetadataRoute.Sitemap[number] & {
  /** False for the pages that only /sitemap-more.xml lists */
  main: boolean;
};

/** Every page search engines may index, most important first. */
export function sitePages(): SitePage[] {
  const siteUrl = getSiteUrl();

  // Live pages change every hour, so they carry no lastModified: a date that moves on every deploy tells
  // search engines nothing, and they learn to ignore it. Pages with real edit dates keep theirs.

  // City pages
  const cities = ['delhi', 'noida', 'gurugram', 'ghaziabad', 'faridabad'];
  const cityUrls: MetadataRoute.Sitemap = cities.map((city) => ({
    url: `${siteUrl}/${city}`,
    changeFrequency: 'hourly',
    priority: 0.8,
  }));

  // Cities outside NCR (live station data comes from the CPCB feed) and their areas
  const otherCityUrls2: MetadataRoute.Sitemap = ALL_OTHER_CITIES.flatMap((c) => [
    { url: `${siteUrl}/${c.key}`, changeFrequency: 'hourly' as const, priority: 0.8 },
    ...c.areas.map((a) => ({
      url: `${siteUrl}/${c.key}/${areaSlug(a.name)}`,
      changeFrequency: 'hourly' as const,
      priority: 0.7,
    })),
  ]);

  // Delhi locality pages - derived from verified station registry
  const delhiStations = DELHI_NCR_STATIONS.filter((s) => s.city === 'Delhi');
  const delhiLocalityUrls: MetadataRoute.Sitemap = delhiStations.map((station) => ({
    url: `${siteUrl}/delhi/${station.slug}`,
    changeFrequency: 'hourly',
    priority: 0.85,
  }));

  // Areas without a station (estimate pages) in every city that has locality routes
  const unmonUrls: MetadataRoute.Sitemap = routedLocalities().filter(hasStationNearby).map((u) => ({
    url: `${siteUrl}${localityPath(u)}`,
    changeFrequency: 'hourly',
    priority: 0.75,
  }));

  const noidaStations = DELHI_NCR_STATIONS.filter((s) => s.city === 'Noida');
  const noidaLocalityUrls: MetadataRoute.Sitemap = noidaStations.map((station) => ({
    url: `${siteUrl}/noida/${station.slug}`,
    changeFrequency: 'hourly',
    priority: 0.75,
  }));

  const otherCityUrls: MetadataRoute.Sitemap = (['Gurugram', 'Ghaziabad', 'Faridabad'] as const).flatMap((city) =>
    DELHI_NCR_STATIONS.filter((s) => s.city === city).map((station) => ({
      url: `${siteUrl}/${city.toLowerCase()}/${station.slug}`,
      changeFrequency: 'hourly' as const,
      priority: 0.75,
    }))
  );

  // Learn / Knowledge Centre articles
  const learnArticles = [
    'learn/what-is-aqi',
    'learn/pm25-vs-pm10',
    'learn/indian-aqi-categories',
    'learn/how-aqi-is-calculated',
    'learn/air-pollution-health-effects',
    'learn/how-to-read-aqi',
    'learn/delhi-pollution-guide',
  ] as const;
  const learnUrls: MetadataRoute.Sitemap = learnArticles.map((page) => ({
    url: `${siteUrl}/${page}`,
    lastModified: updated(page),
    changeFrequency: 'monthly',
    priority: 0.65,
  }));

  const staticPages: MetadataRoute.Sitemap = (['about', 'contact', 'privacy', 'terms', 'disclaimer'] as const).map((page) => ({
    url: `${siteUrl}/${page}`,
    lastModified: updated(page),
    changeFrequency: 'yearly',
    priority: 0.3,
  }));

  const all: MetadataRoute.Sitemap = [
    {
      url: siteUrl,
      changeFrequency: 'hourly',
      priority: 1.0,
    },
    {
      // Its content changes only when the stage in force changes (or is re-checked), so it carries that date.
      url: `${siteUrl}/grap`,
      lastModified: new Date(`${lastReviewed(GRAP_STATUS)}T00:00:00+05:30`),
      changeFrequency: 'daily',
      priority: 0.9,
    },
    {
      url: `${siteUrl}/bs4-car-allowed-in-delhi-today`,
      lastModified: new Date(`${WINTER_RULES_CHECKED}T00:00:00+05:30`),
      changeFrequency: 'daily',
      priority: 0.9,
    },
    {
      // Worked out again from the newest readings and weather all day long
      url: `${siteUrl}/aqi-forecast`,
      changeFrequency: 'hourly',
      priority: 0.9,
    },
    ...FORECAST_CITIES.map((c, i) => ({
      url: `${siteUrl}/aqi-forecast/${c.key}`,
      changeFrequency: 'hourly' as const,
      priority: i < MAIN_FORECAST_CITIES ? 0.85 : 0.6,
    })),
    {
      url: `${siteUrl}/aqi-to-cigarettes`,
      lastModified: updated('aqi-to-cigarettes'),
      changeFrequency: 'monthly',
      priority: 0.8,
    },
    {
      url: `${siteUrl}/what-time-is-aqi-lowest`,
      lastModified: updated('what-time-is-aqi-lowest'),
      changeFrequency: 'monthly',
      priority: 0.9,
    },
    {
      url: `${siteUrl}/cleanest-cities-in-india`,
      changeFrequency: 'daily',
      priority: 0.9,
    },
    {
      // Rendered live on every request; the ranking changes every hour.
      url: `${siteUrl}/most-polluted-areas-today`,
      changeFrequency: 'hourly',
      priority: 0.9,
    },
    {
      url: `${siteUrl}/most-polluted-cities-in-india`,
      changeFrequency: 'hourly',
      priority: 0.9,
    },
    {
      url: `${siteUrl}/year-in-air-2026`,
      lastModified: new Date(`${YEAR_META.built}T00:00:00+05:30`),
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    ...YEAR_CITIES.map((c) => ({
      url: `${siteUrl}/year-in-air-2026/${c.key}`,
      lastModified: new Date(`${YEAR_META.built}T00:00:00+05:30`),
      changeFrequency: 'monthly' as const,
      priority: 0.6,
    })),
    {
      url: `${siteUrl}/cities`,
      changeFrequency: 'weekly',
      priority: 0.8,
    },
    {
      url: `${siteUrl}/embed`,
      lastModified: updated('embed'),
      changeFrequency: 'monthly',
      priority: 0.6,
    },
    {
      url: `${siteUrl}/air-purifier-calculator`,
      lastModified: updated('air-purifier-calculator'),
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    {
      url: `${siteUrl}/air-purifiers`,
      lastModified: new Date(`${GUIDE_REVIEWED}T00:00:00+05:30`),
      changeFrequency: 'monthly',
      priority: 0.75,
    },
    {
      url: `${siteUrl}/learn`,
      changeFrequency: 'weekly',
      priority: 0.7,
    },
    ...cityUrls,
    ...otherCityUrls2,
    ...delhiLocalityUrls,
    ...unmonUrls,
    ...noidaLocalityUrls,
    ...otherCityUrls,
    ...learnUrls,
    ...staticPages,
  ];

  // The written-up metros and Delhi NCR are always in the main sitemap
  const isMain = (url: string) => {
    const [first, second] = new URL(url).pathname.split('/').filter(Boolean);
    if (first === 'aqi-forecast' && second) return FORECAST_CITIES.findIndex((c) => c.key === second) < MAIN_FORECAST_CITIES;
    const city = first === 'year-in-air-2026' ? second : first;
    const other = city ? OTHER_CITY_BY_KEY[city] : undefined;
    return !other || other.areas.length > 0 || MAIN_CITIES.has(other.key);
  };

  // A URL must appear once; keep the first (highest-priority) entry
  const seen = new Set<string>();
  return all
    .filter((e) => (seen.has(e.url) ? false : (seen.add(e.url), true)))
    .map((e) => ({ ...e, main: isMain(e.url) }));
}
