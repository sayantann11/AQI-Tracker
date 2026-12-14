import React from 'react';
import Link from 'next/link';
import type { UnmonitoredLocality } from '@/lib/fixtures/delhi-stations';
import { Navigation } from '@/components/Navigation';
import { Footer } from '@/components/Footer';
import { LiveAQISection } from '@/components/addons/LiveAQISection';
import { placeSlug } from '@/lib/places';
import { getSiteUrl } from '@/lib/site';
import { CITY_ROUTE, localityLabel, localityPath, nearbyLocalities, nearestStations } from '@/lib/localities';
import { compassDirection, dayLabel, INDIA_PM25_24H_LIMIT, liveSentences, weekSentences } from '@/lib/aqi/area-insights';
import { getNcrAreaLive, type AreaLive } from '@/lib/server/area-live';

export interface EstimateNear {
  key: string;
  /** Already includes the city where useful, e.g. "Sector-51 Gurugram" */
  label: string;
  km: number;
  agency: string;
  href: string | null;
  /** Compass direction from the area to the station, e.g. "south-east" */
  direction: string;
}

export interface EstimateViewProps {
  name: string;
  /** e.g. "Delhi" */
  cityName: string;
  /** First URL segment of the city page, e.g. "delhi" */
  cityRoute: string;
  path: string;
  slug: string;
  /** Title label, e.g. "Saket, Delhi" */
  label: string;
  description: string;
  sources?: string;
  near: EstimateNear[];
  others: { name: string; href: string }[];
  /** Live readings and the area's own 7-day pattern; null when nothing could be read */
  live?: AreaLive | null;
}

const stationLabel = (name: string, city: string) => (name.toLowerCase().includes(city.toLowerCase()) ? name : `${name}, ${city}`);

/** Wrapper for the Delhi NCR areas: nearest stations come from the NCR registry. */
export async function LocalityEstimatePage({ locality: u }: { locality: UnmonitoredLocality }) {
  const nearest = nearestStations(u.latitude, u.longitude, 3);
  const live = await getNcrAreaLive(
    u.name,
    u.city,
    u.latitude,
    u.longitude,
    nearest.map((n) => n.station.id)
  );
  return (
    <EstimatePageView
      name={u.name}
      cityName={u.city}
      cityRoute={CITY_ROUTE[u.city]!}
      path={localityPath(u)!}
      slug={placeSlug(u.name)}
      label={localityLabel(u)}
      description={u.description}
      sources={u.sources}
      near={nearest.map(({ station, km, path }) => ({
        key: station.id,
        label: stationLabel(station.name, station.city),
        km,
        agency: station.agency,
        href: path,
        direction: compassDirection(u.latitude, u.longitude, station.latitude, station.longitude),
      }))}
      others={nearbyLocalities(u, 8).map((o) => ({ name: o.name, href: localityPath(o)! }))}
      live={live}
    />
  );
}

/**
 * Page for an area without its own CPCB station: live estimate from the nearest
 * official stations, which stations it uses, local sources, nearby areas and an FAQ.
 */
export function EstimatePageView({ name, cityName, cityRoute, path, slug, label, description, sources, near, others, live }: EstimateViewProps) {
  const siteUrl = getSiteUrl();
  const nearestNames = near.length > 0 ? near.map((n) => n.label).join(', ') : 'the nearest stations in the network';
  const u = { name, city: cityName, description, sources };
  const readings = live?.readings ?? {};
  const nowText = liveSentences(
    name,
    cityName,
    near.map((n) => ({
      label: n.label,
      km: n.km,
      direction: n.direction,
      aqi: readings[n.key]?.aqi ?? null,
      category: readings[n.key]?.category ?? null,
      pm25: readings[n.key]?.pm25 ?? null,
      pollutant: readings[n.key]?.pollutant ?? null,
    })),
    live?.estimate ?? null,
    live?.cityAvg ?? null
  );
  const week = live?.week ?? null;
  const weekText = week ? weekSentences(name, week) : [];
  const maxDay = week ? Math.max(...week.days.map((d) => d.pm25), INDIA_PM25_24H_LIMIT) : 1;

  const faqs = [
    {
      q: `What is the AQI in ${u.name} today?`,
      a: `${live?.estimate ? `When this page was loaded the estimate was AQI ${live.estimate.aqi} (${live.estimate.category}). ` : ''}There is no official monitoring station in ${u.name}, so AirScope estimates the AQI from the nearest CPCB network stations (${nearestNames}), weighted by distance. The estimate refreshes every few minutes from the official hourly feed.`,
    },
    {
      q: `Why is air pollution high in ${u.name}?`,
      a: u.sources
        ? `The main local sources are: ${u.sources} In winter, low wind and cold nights can trap pollution close to the ground.`
        : `Local traffic, construction dust and diesel generators add to regional pollution, which builds up in winter when winds are low.`,
    },
    {
      q: `How can I protect myself from pollution in ${u.name}?`,
      a: `When the AQI is above 200 (Poor), limit outdoor exercise, wear a well-fitted N95 mask outside, keep windows closed during the worst hours and run a HEPA air purifier sized for your room.`,
    },
  ];

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: siteUrl },
      { '@type': 'ListItem', position: 2, name: `${u.city} AQI`, item: `${siteUrl}/${cityRoute}` },
      { '@type': 'ListItem', position: 3, name: `${u.name} AQI`, item: `${siteUrl}${path}` },
    ],
  };
  const faqJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#090d12]">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }} />
      <Navigation />

      <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-8">
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-gray-400">
          <Link href="/" className="hover:text-emerald-400">Home</Link>
          <span>/</span>
          <Link href={`/${cityRoute}`} className="hover:text-emerald-400">{u.city}</Link>
          <span>/</span>
          <span className="text-white font-medium">{u.name}</span>
        </nav>

        <header className="space-y-3">
          <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">{label} Air Quality (AQI) Today</h1>
          <p className="text-gray-300 leading-relaxed">{u.description}</p>
        </header>

        <LiveAQISection target={{ kind: 'place', id: slug }} pagePath={path} title={`${u.name} AQI right now (estimate)`} />

        {nowText.length > 0 && (
          <section className="rounded-xl border border-white/10 bg-[#0e141f] p-5 space-y-2">
            <h2 className="text-base font-bold text-white">How the air in {u.name} compares right now</h2>
            <p className="text-sm text-gray-300 leading-relaxed">{nowText.join(' ')}</p>
          </section>
        )}

        {week && (
          <section className="rounded-xl border border-white/10 bg-[#0e141f] p-5 space-y-4">
            <h2 className="text-base font-bold text-white">{u.name} over the last {week.days.length} days</h2>
            <p className="text-sm text-gray-300 leading-relaxed">{weekText.join(' ')}</p>
            <ol className="space-y-1.5" aria-label={`Daily average PM2.5 in ${u.name}`}>
              {week.days.map((d) => (
                <li key={d.date} className="flex items-center gap-3 text-xs">
                  <span className="w-20 shrink-0 text-gray-400">{dayLabel(d.date)}</span>
                  <span className="flex-1 h-2.5 rounded bg-white/5 overflow-hidden">
                    <span
                      className={`block h-full rounded ${d.pm25 > INDIA_PM25_24H_LIMIT ? 'bg-orange-400' : 'bg-emerald-400'}`}
                      style={{ width: `${Math.max(2, Math.round((d.pm25 / maxDay) * 100))}%` }}
                    />
                  </span>
                  <span className="w-20 shrink-0 text-right font-mono text-gray-300">{d.pm25} µg/m³</span>
                </li>
              ))}
            </ol>
            <p className="text-xs text-gray-500">
              Daily averages of hourly PM2.5 at {u.name}&apos;s coordinates from the Copernicus CAMS model (via Open-Meteo). Models can
              read lower than ground stations in heavy smog, so use this for the pattern, not exact values. Orange days are above
              India&apos;s 24-hour limit of {INDIA_PM25_24H_LIMIT} µg/m³.
            </p>
          </section>
        )}

        <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-xl border border-white/10 bg-[#0e141f] p-5 space-y-3">
            <h2 className="text-base font-bold text-white">Stations this estimate uses</h2>
            <p className="text-xs text-gray-400">
              {u.name} has no official monitor. The number above blends live readings from the nearest CPCB network stations within
              15 km, giving closer stations more weight.
            </p>
            <ul className="space-y-2">
              {near.map((n) => (
                <li key={n.key} className="flex items-center justify-between gap-3 text-sm">
                  {n.href ? (
                    <Link href={n.href} className="text-emerald-400 hover:underline">{n.label}</Link>
                  ) : (
                    <span className="text-gray-200">{n.label}</span>
                  )}
                  <span className="text-xs font-mono text-gray-400 shrink-0">
                    {readings[n.key]?.aqi != null ? `AQI ${readings[n.key]!.aqi} · ` : ''}
                    {n.km.toFixed(1)} km {n.direction} · {n.agency}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#0e141f] p-5 space-y-3">
            <h2 className="text-base font-bold text-white">What pollutes the air in {u.name}</h2>
            <p className="text-sm text-gray-300 leading-relaxed">
              {u.sources ?? 'Local traffic, construction dust and diesel generators, on top of regional smog that builds up in winter.'}
            </p>
            <p className="text-xs text-gray-400">
              Choosing a purifier? Use the{' '}
              <Link href="/air-purifier-calculator" className="text-emerald-400 hover:underline">air purifier size calculator</Link>.
            </p>
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-bold text-white">Frequently asked questions</h2>
          {faqs.map((f) => (
            <details key={f.q} className="rounded-xl border border-white/10 bg-[#0e141f] p-4">
              <summary className="cursor-pointer text-sm font-semibold text-white">{f.q}</summary>
              <p className="mt-2 text-sm text-gray-300 leading-relaxed">{f.a}</p>
            </details>
          ))}
        </section>

        {others.length > 0 && (
          <section className="space-y-3">
            <h2 className="text-lg font-bold text-white">AQI in nearby areas</h2>
            <div className="flex flex-wrap gap-2 text-xs">
              {others.map((o) => (
                <Link
                  key={o.name}
                  href={o.href}
                  className="px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-gray-200"
                >
                  {o.name}
                </Link>
              ))}
              <Link
                href={`/${cityRoute}`}
                className="px-3 py-1.5 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/20 text-emerald-400 font-medium"
              >
                All {u.city} →
              </Link>
            </div>
          </section>
        )}

        <p className="text-xs text-gray-500">
          Source: CPCB (Central Pollution Control Board) real-time data via data.gov.in. Estimates use distance-weighted readings from
          stations within 15 km. Hourly forecast from Copernicus CAMS via Open-Meteo.
        </p>
      </main>

      <Footer />
    </div>
  );
}
