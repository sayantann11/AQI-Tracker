import React from 'react';
import type { StationMeasurement } from '@/types/aqi';
import type { StationMetadata } from '@/lib/fixtures/delhi-stations';
import { agencyName } from '@/lib/agencies';
import { getAQICategory } from '@/lib/aqi/category';
import { STATION_FAQS, SURROUNDINGS, SURROUNDINGS_SOURCE, stationSite } from '@/lib/fixtures/station-notes';
import { forecastLink } from '@/lib/forecast-cities';
import { homeStationHref } from '@/lib/home-link';
import { CITY_ROUTE, stationPath } from '@/lib/localities';
import { getStationInsights, type StationInsightData } from '@/lib/server/station-live';
import { stationTenDay } from '@/lib/server/ten-day';
import { getSiteUrl } from '@/lib/site';
import { stationSearchName } from '@/lib/station-label';
import { stationYear } from '@/lib/station-year';
import { YEAR_META, yearFor } from '@/lib/year-in-air';
import Link from './Link';
import { Footer } from './Footer';
import { Navigation } from './Navigation';
import { NearbyPlaces } from './NearbyPlaces';
import { StationYear } from './StationYear';
import { TenDayForecast } from './TenDayForecast';
import { WeekPattern } from './WeekPattern';
import { LiveAQISection } from './addons/LiveAQISection';

const BOX = 'rounded-xl border border-white/10 bg-[#0e141f] p-5 sm:p-6';
const CHIP = 'px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-gray-300 hover:text-white transition-colors';

/** Each pollutant's own AQI. The highest one is the AQI of the place. */
function Pollutants({ reading }: { reading: StationMeasurement }) {
  const rows = Object.values(reading.pollutants)
    .filter((p) => p.isAvailable && p.subIndex !== null)
    .sort((a, b) => b.subIndex! - a.subIndex!);
  return (
    <table className="w-full text-sm">
      <caption className="pb-3 text-left text-xs text-gray-400 leading-relaxed">
        The AQI of a place is the highest of these numbers. Levels are averages of the last 24 hours, or 8 hours for ozone and carbon monoxide.
      </caption>
      <thead className="sr-only">
        <tr><th scope="col">Pollutant</th><th scope="col">AQI</th><th scope="col">Level</th></tr>
      </thead>
      <tbody>
        {rows.map((p) => (
          <tr key={p.id}>
            <th scope="row" className="py-1.5 pr-4 text-left font-normal text-gray-300 whitespace-nowrap">{p.formula}</th>
            <td className="py-1.5 w-full">
              <span className="flex items-center gap-3">
                <span aria-hidden="true" className="flex-1 h-2 rounded bg-white/5 overflow-hidden">
                  <span
                    className="block h-full rounded"
                    style={{ width: `${Math.max(1, p.subIndex! / 5)}%`, backgroundColor: getAQICategory(p.subIndex).textColor }}
                  />
                </span>
                <span className="w-8 text-right font-semibold text-white tabular-nums">{p.subIndex}</span>
              </span>
            </td>
            <td className="py-1.5 pl-4 text-right text-gray-400 whitespace-nowrap tabular-nums">{p.value} {p.unit}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function faqsFor(station: StationMetadata, name: string, { now, when }: StationInsightData) {
  const year = stationYear(station.id);
  const city = yearFor(CITY_ROUTE[station.city]);
  const faqs = [
    {
      q: `What is the AQI in ${name} today?`,
      a: now
        ? `At ${when}, the official monitor at ${name} read AQI ${now.aqi} (${now.category.label})${now.pollutants.pm25.value !== null ? `, with PM2.5 at ${now.pollutants.pm25.value} µg/m³` : ''}. The number at the top of this page follows the monitor through the day.`
        : `The official monitor at ${name} has no current reading. The number at the top of this page is worked out from the nearest monitors until it reports again.`,
    },
  ];
  if (now) {
    faqs.push({ q: `Is it safe to go outside in ${name} today?`, a: `${now.category.actionAdvice} ${now.category.sensitiveGroupAdvice}` });
  }
  if (year?.rank && city) {
    const [here, there] = [Math.round(year.avg), Math.round(city.avg)];
    faqs.push({
      q: `Is ${name} more polluted than the rest of ${city.name}?`,
      a: `${here - there > 2 ? 'Yes' : there - here > 2 ? 'No' : 'It is about the same'}. PM2.5 at ${name} averaged ${here} µg/m³ in ${YEAR_META.year}, against ${there} across ${city.name}.`,
    });
  }
  return [...faqs, ...(STATION_FAQS[station.id] ?? [])];
}

/** Page of one official monitor: its reading, forecast, record of the year and where it stands. */
export async function StationPage({ station }: { station: StationMetadata }) {
  const siteUrl = getSiteUrl();
  const name = stationSearchName(station);
  const route = CITY_ROUTE[station.city];
  const path = stationPath(station);
  const insights = await getStationInsights(station);
  const { now, sentences, week } = insights;
  const agency = agencyName(now?.agency ?? station.agency);
  const surroundings = SURROUNDINGS[station.id] as string | undefined;
  const faqs = faqsFor(station, name, insights);

  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: siteUrl },
        { '@type': 'ListItem', position: 2, name: `${station.city} AQI`, item: `${siteUrl}/${route}` },
        { '@type': 'ListItem', position: 3, name: `${name} AQI`, item: `${siteUrl}${path}` },
      ],
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: faqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#090d12]">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <Navigation />

      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        <header className="space-y-3">
          <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-gray-400">
            <Link href="/" className="hover:text-emerald-400">Home</Link>
            <span>/</span>
            <Link href={`/${route}`} className="hover:text-emerald-400">{station.city}</Link>
            <span>/</span>
            <span className="text-white font-medium">{name}</span>
          </nav>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight text-balance">{name} AQI today</h1>
          <p className="text-sm text-gray-300">
            {name.includes(station.city) ? '' : `${station.city}. `}Hourly readings of the official monitor, run by the {agency}.
          </p>
        </header>

        <LiveAQISection target={{ kind: 'station', id: station.id }} pagePath={path} title={`${name} AQI right now`} />

        <TenDayForecast name={name} forecast={stationTenDay(station.id)} more={forecastLink(route)} />

        {now && (
          <section aria-labelledby="now" className={`${BOX} grid lg:grid-cols-2 gap-x-12 gap-y-6`}>
            <div className="min-w-0 space-y-3">
              <h2 id="now" className="text-base font-bold text-white">How {name} compares right now</h2>
              <p className="text-sm text-gray-300 leading-relaxed">{sentences.join(' ')}</p>
            </div>
            <div className="min-w-0">
              <Pollutants reading={now} />
            </div>
          </section>
        )}

        <StationYear station={station} />

        {week && <WeekPattern name={name} week={week} />}

        <section aria-labelledby="monitor" className={`${BOX} space-y-3`}>
          <h2 id="monitor" className="text-base font-bold text-white">Where the {name} monitor stands</h2>
          <p className="text-sm text-gray-300 leading-relaxed max-w-3xl">
            {[`The ${agency} runs this monitor.`, ...stationSite(station.id)].join(' ')}
          </p>
          {surroundings && (
            <p className="text-sm text-gray-300 leading-relaxed max-w-3xl">
              Reporters who{' '}
              <a href={SURROUNDINGS_SOURCE} target="_blank" rel="noopener noreferrer" className="text-emerald-400 hover:underline">visited Delhi&apos;s monitors in 2024</a>{' '}
              found {surroundings}. India&apos;s rules ask for at least 20 m from trees, and twice a building&apos;s height from buildings,
              because both can shift a reading. So don&apos;t make much of small differences between monitors.
            </p>
          )}
          <p className="text-sm text-gray-300">
            Position:{' '}
            <a
              href={`https://www.google.com/maps?q=${station.latitude},${station.longitude}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-emerald-400 hover:underline"
            >
              {station.latitude.toFixed(4)}° N, {station.longitude.toFixed(4)}° E
            </a>
            . In the CPCB network it is called {station.name}. You can also{' '}
            <Link href={homeStationHref(station.id)} className="text-emerald-400 hover:underline">open it on the live map</Link>.
          </p>
        </section>

        <section aria-labelledby="questions" className="space-y-4">
          <h2 id="questions" className="text-lg font-bold text-white">Questions about the air in {name}</h2>
          {faqs.map((f) => (
            <div key={f.q} className={`${BOX} space-y-1.5`}>
              <h3 className="text-sm font-semibold text-white">{f.q}</h3>
              <p className="text-sm text-gray-300 leading-relaxed">{f.a}</p>
            </div>
          ))}
        </section>

        <NearbyPlaces station={station} />

        <nav aria-label="Learn about air quality" className="flex flex-wrap gap-2 text-xs">
          <Link href="/learn/indian-aqi-categories" className={CHIP}>What each AQI level means</Link>
          <Link href="/learn/pm25-vs-pm10" className={CHIP}>PM2.5 and PM10</Link>
          <Link href="/what-time-is-aqi-lowest" className={CHIP}>What time is the AQI lowest?</Link>
          <Link href="/aqi-to-cigarettes" className={CHIP}>AQI in cigarettes</Link>
          <Link href="/most-polluted-areas-today" className={CHIP}>Most polluted areas today</Link>
        </nav>

        <p className="text-xs text-gray-400">
          Source: CPCB (Central Pollution Control Board) real-time data via data.gov.in. General guidance, not medical advice.{' '}
          <Link href="/disclaimer" className="underline">Disclaimer</Link>
        </p>
      </main>

      <Footer />
    </div>
  );
}
