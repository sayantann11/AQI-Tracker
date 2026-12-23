import { MetadataRoute } from 'next';
import { DELHI_NCR_STATIONS } from '@/lib/fixtures/delhi-stations';
import { hasStationNearby, localityPath, routedLocalities } from '@/lib/localities';
import { getSiteUrl } from '@/lib/site';
import { ALL_OTHER_CITIES, areaSlug } from '@/lib/fixtures/other-cities';
import { GRAP_STATUS } from '@/config/grap';
import { lastReviewed } from '@/lib/grap/schedule';
import { WINTER_RULES_CHECKED } from '@/lib/grap/winter-rules';
import { YEAR_CITIES, YEAR_META } from '@/lib/year-in-air';
import { GUIDE_REVIEWED } from '@/lib/purifier-guide';

export default function sitemap(): MetadataRoute.Sitemap {
  const siteUrl = getSiteUrl();

  // Live pages change every hour, so they carry no lastModified: a date that moves on every deploy tells
  // search engines nothing, and they learn to ignore it. Pages with real edit dates keep theirs.
  // Fixed release date for verified educational and static knowledge resources
  const contentReleaseDate = new Date('2024-11-01T00:00:00.000Z');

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
    'what-is-aqi',
    'pm25-vs-pm10',
    'indian-aqi-categories',
    'how-aqi-is-calculated',
    'air-pollution-health-effects',
    'how-to-read-aqi',
    'delhi-pollution-guide',
  ];
  const learnUrls: MetadataRoute.Sitemap = learnArticles.map((slug) => ({
    url: `${siteUrl}/learn/${slug}`,
    lastModified: contentReleaseDate,
    changeFrequency: 'monthly',
    priority: 0.65,
  }));

  const staticPages: MetadataRoute.Sitemap = ['about', 'contact', 'privacy', 'terms', 'disclaimer'].map((slug) => ({
    url: `${siteUrl}/${slug}`,
    lastModified: contentReleaseDate,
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
      url: `${siteUrl}/aqi-to-cigarettes`,
      lastModified: new Date('2026-12-23T00:00:00+05:30'),
      changeFrequency: 'monthly',
      priority: 0.8,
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
      lastModified: new Date('2026-12-07T00:00:00.000Z'),
      changeFrequency: 'monthly',
      priority: 0.6,
    },
    {
      url: `${siteUrl}/air-purifier-calculator`,
      lastModified: new Date('2026-12-07T00:00:00.000Z'),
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
      lastModified: contentReleaseDate,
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

  // A URL must appear once; keep the first (highest-priority) entry
  const seen = new Set<string>();
  return all.filter((e) => (seen.has(e.url) ? false : (seen.add(e.url), true)));
}
