import React from 'react';
import Link from 'next/link';
import type { UnmonitoredLocality } from '@/lib/fixtures/delhi-stations';
import { Navigation } from '@/components/Navigation';
import { Footer } from '@/components/Footer';
import { LiveAQISection } from '@/components/addons/LiveAQISection';
import { placeSlug } from '@/lib/places';
import { getSiteUrl } from '@/lib/site';
import { CITY_ROUTE, localityLabel, localityPath, nearbyLocalities, nearestStations } from '@/lib/localities';

/**
 * Page for a locality without its own CPCB station: live estimate from the nearest
 * official stations, which stations it uses, local sources, nearby areas and an FAQ.
 */
export function LocalityEstimatePage({ locality: u }: { locality: UnmonitoredLocality }) {
  const siteUrl = getSiteUrl();
  const slug = placeSlug(u.name);
  const path = localityPath(u)!;
  const cityRoute = CITY_ROUTE[u.city]!;
  const label = localityLabel(u);
  const near = nearestStations(u.latitude, u.longitude, 3);
  const others = nearbyLocalities(u, 8);
  const nearestNames = near.map((n) => n.station.name).join(', ');
  const stationLabel = (name: string, city: string) => (name.toLowerCase().includes(city.toLowerCase()) ? name : `${name}, ${city}`);

  const faqs = [
    {
      q: `What is the AQI in ${u.name} today?`,
      a: `There is no official monitoring station in ${u.name}, so AirScope estimates the AQI from the nearest CPCB network stations (${nearestNames}), weighted by distance. The estimate refreshes every few minutes from the official hourly feed.`,
    },
    {
      q: `Why is air pollution high in ${u.name}?`,
      a: u.sources
        ? `The main local sources are: ${u.sources} In winter, low wind and cold nights trap pollution across Delhi NCR, and crop-residue smoke adds to it.`
        : `Local traffic, construction dust and diesel generators add to regional pollution, which builds up across Delhi NCR in winter when winds are low.`,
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

        <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-xl border border-white/10 bg-[#0e141f] p-5 space-y-3">
            <h2 className="text-base font-bold text-white">Stations this estimate uses</h2>
            <p className="text-xs text-gray-400">
              {u.name} has no official monitor. The number above blends live readings from the nearest CPCB network stations within
              15 km, giving closer stations more weight.
            </p>
            <ul className="space-y-2">
              {near.map(({ station, km, path: p }) => (
                <li key={station.id} className="flex items-center justify-between gap-3 text-sm">
                  {p ? (
                    <Link href={p} className="text-emerald-400 hover:underline">{stationLabel(station.name, station.city)}</Link>
                  ) : (
                    <span className="text-gray-200">{stationLabel(station.name, station.city)}</span>
                  )}
                  <span className="text-xs font-mono text-gray-400 shrink-0">{km.toFixed(1)} km · {station.agency}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#0e141f] p-5 space-y-3">
            <h2 className="text-base font-bold text-white">What pollutes the air in {u.name}</h2>
            <p className="text-sm text-gray-300 leading-relaxed">
              {u.sources ?? 'Local traffic, construction dust and diesel generators, on top of regional smog that builds up across Delhi NCR in winter.'}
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
                  href={localityPath(o)!}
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
