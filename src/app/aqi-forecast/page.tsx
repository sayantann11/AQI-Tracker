import React from 'react';
import type { Metadata } from 'next';
import Link from '@/components/Link';
import { Navigation } from '@/components/Navigation';
import { Footer } from '@/components/Footer';
import { ForecastSource } from '@/components/TenDayForecast';
import { FORECAST_CHECK, FORECAST_META, type ForecastDay } from '@/lib/aqi/ten-day';
import { getAQICategory } from '@/lib/aqi/category';
import { FORECAST_CITIES } from '@/lib/forecast-cities';
import { cityTenDay } from '@/lib/server/ten-day';
import { getSiteUrl } from '@/lib/site';
import { fullDay, shortDay } from '@/lib/ten-day-text';
import { longDate } from '@/lib/year-in-air';

/** Rendered per request from the newest readings, never an old saved page. */
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const siteUrl = getSiteUrl();
const url = `${siteUrl}/aqi-forecast`;
const title = `AQI Forecast India: Tomorrow and Next 10 Days, ${FORECAST_CITIES.length} Cities`;
const description = `Expected AQI tomorrow and for the next 10 days in Delhi, Noida, Gurugram, Mumbai, Bengaluru, Kolkata and ${FORECAST_CITIES.length - 6} more cities, tested against official CPCB readings.`;

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: url },
  openGraph: { title, description, url, type: 'website' },
  twitter: { card: 'summary', title, description },
};

const all = FORECAST_CHECK.city;

const faqs = [
  {
    q: 'Can the AQI be forecast?',
    a: `Yes, for a few days with fair confidence. On ${FORECAST_META.testDays} test days in autumn 2026, our forecast of a city's average AQI for tomorrow was in the right category ${all[0].same}% of the time and at most one category off ${all[0].near}% of the time. On day 10 that was ${all[9].same}% and ${all[9].near}%.`,
  },
  {
    q: 'Is there an AQI forecast for the next 15 days?',
    a: 'We stop at 10 days. AQI depends on wind and rain, and weather forecasts lose most of their skill after about 10 days, so a value for day 15 would be close to a guess.',
  },
  {
    q: 'What makes the AQI rise or fall from one day to the next?',
    a: 'Mostly the weather. Strong wind carries smoke away, rain washes it out, and a warm afternoon lets it mix into a deeper layer of air. Calm, cold nights do the opposite, which is why north Indian cities have their worst days in November, December and January.',
  },
];

const jsonLd = [
  { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faqs.map((q) => ({ '@type': 'Question', name: q.q, acceptedAnswer: { '@type': 'Answer', text: q.a } })) },
  {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: siteUrl },
      { '@type': 'ListItem', position: 2, name: 'AQI forecast', item: url },
    ],
  },
];

const lowest = (days: ForecastDay[]) => days.reduce((a, b) => (b.aqi < a.aqi ? b : a));

export default async function ForecastHubPage() {
  const forecasts = await Promise.all(FORECAST_CITIES.map(async (city) => ({ city, f: await cityTenDay(city.key) })));
  const rows = forecasts.flatMap(({ city, f }) => (f ? [{ city, now: f.now, tomorrow: f.days[0], best: lowest(f.days) }] : [])).sort((a, b) => b.tomorrow.aqi - a.tomorrow.aqi);
  const missing = forecasts.filter((r) => !r.f).map((r) => r.city);
  const worst = rows[0];
  const cleanest = rows[rows.length - 1];

  return (
    <div className="min-h-screen flex flex-col bg-[#090d12]">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <Navigation />
      <main className="flex-1 w-full max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-14">
        <header className="space-y-4">
          <h1 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight text-balance">AQI forecast: tomorrow and the next 10 days</h1>
          <p className="text-lg text-gray-300 max-w-2xl leading-relaxed">
            {worst ? (
              <>
                Tomorrow, {fullDay(worst.tomorrow.date)}, the worst air among {rows.length} big Indian cities should be in{' '}
                <strong className="text-white">{worst.city.name}</strong>, with an AQI of about {worst.tomorrow.aqi} ({worst.tomorrow.category.label}). {cleanest.city.name} should have the cleanest, at about {cleanest.tomorrow.aqi}.
              </>
            ) : (
              'Pick a city for its AQI tomorrow and on each of the next 10 days.'
            )}
          </p>
        </header>

        <section aria-labelledby="cities" className="space-y-4">
          <h2 id="cities" className="text-2xl font-bold text-white">AQI tomorrow by city</h2>
          <p className="text-gray-400 max-w-2xl">City averages. Open a city for every day, the likely range and each of its areas.</p>
          {rows.length > 0 && (
            <table className="w-full text-left tabular-nums">
              <caption className="sr-only">AQI now, tomorrow and on the cleanest of the next 10 days in {rows.length} cities</caption>
              <thead className="text-sm text-gray-400">
                <tr>
                  <th scope="col" className="py-2 pr-3 font-normal">City</th>
                  <th scope="col" className="py-2 pr-3 text-right font-normal">Now</th>
                  <th scope="col" className="py-2 pr-3 text-right font-normal">Tomorrow</th>
                  <th scope="col" className="py-2 text-right font-normal">Cleanest day ahead</th>
                </tr>
              </thead>
              <tbody>
                {rows.map(({ city, now, tomorrow, best }) => (
                  <tr key={city.key} className="border-t border-white/10">
                    <th scope="row" className="py-2.5 pr-3 text-left font-semibold">
                      <Link href={`/aqi-forecast/${city.key}`} className="text-white hover:text-emerald-400">{city.name}</Link>
                    </th>
                    <td className="py-2.5 pr-3 text-right" style={{ color: getAQICategory(now).textColor }}>{now}</td>
                    <td className="py-2.5 pr-3 text-right"><strong style={{ color: tomorrow.category.textColor }}>{tomorrow.aqi}</strong></td>
                    <td className="py-2.5 text-right">
                      <span style={{ color: best.category.textColor }}>{best.aqi}</span>
                      <span className="block sm:inline sm:pl-2 text-sm text-gray-400">{shortDay(best.date)}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {missing.length > 0 && (
            <p className="text-sm text-gray-400">
              No forecast right now, because too few monitors are reporting:{' '}
              {missing.map((c, i) => (
                <React.Fragment key={c.key}>
                  {i > 0 && ', '}
                  <Link href={`/aqi-forecast/${c.key}`} className="underline hover:text-emerald-400">{c.name}</Link>
                </React.Fragment>
              ))}
              .
            </p>
          )}
          <p className="text-sm text-gray-400 max-w-2xl"><ForecastSource /></p>
        </section>

        <section aria-labelledby="accuracy" className="space-y-4">
          <h2 id="accuracy" className="text-2xl font-bold text-white">How good is it?</h2>
          <p className="text-gray-300 leading-relaxed max-w-2xl">
            We tested it on {FORECAST_META.testDays} days between {longDate(FORECAST_META.testedFrom)} and {longDate(FORECAST_META.testedTo)} 2026 that it had never seen, using only what was known on
            the morning of each day. The column &quot;if nothing changed&quot; shows how far off you would be by assuming that the AQI stays as it is.
          </p>
          <table className="w-full max-w-2xl text-left tabular-nums">
            <caption className="sr-only">Average error of city forecasts by days ahead</caption>
            <thead className="text-sm text-gray-400">
              <tr>
                <th scope="col" className="py-2 pr-3 font-normal">Days ahead</th>
                <th scope="col" className="py-2 pr-3 text-right font-normal">Average error</th>
                <th scope="col" className="py-2 pr-3 text-right font-normal">If nothing changed</th>
                <th scope="col" className="py-2 pr-3 text-right font-normal">Right category</th>
                <th scope="col" className="py-2 text-right font-normal">Within one</th>
              </tr>
            </thead>
            <tbody>
              {[1, 2, 3, 5, 7, 10].map((d) => (
                <tr key={d} className="border-t border-white/10">
                  <th scope="row" className="py-2.5 pr-3 text-left font-semibold text-white">{d === 1 ? '1 (tomorrow)' : d}</th>
                  <td className="py-2.5 pr-3 text-right text-gray-200">{all[d - 1].error}</td>
                  <td className="py-2.5 pr-3 text-right text-gray-400">{all[d - 1].unchangedError}</td>
                  <td className="py-2.5 pr-3 text-right text-gray-200">{all[d - 1].same}%</td>
                  <td className="py-2.5 text-right text-gray-200">{all[d - 1].near}%</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="text-sm text-gray-400 max-w-2xl">Errors in AQI points, for the average AQI of 38 cities with three or more monitors. Smog in north India is harder to forecast: errors in Delhi are about one and a half times as large.</p>
        </section>

        <section aria-labelledby="questions" className="space-y-8 max-w-2xl">
          <h2 id="questions" className="sr-only">Common questions</h2>
          {faqs.map((q) => (
            <div key={q.q} className="space-y-2">
              <h3 className="text-xl font-bold text-white">{q.q}</h3>
              <p className="text-gray-300 leading-relaxed">{q.a}</p>
            </div>
          ))}
          <p className="text-gray-300">
            See also: <Link href="/what-time-is-aqi-lowest" className="text-emerald-400 underline">what time of day the AQI is lowest</Link> and{' '}
            <Link href="/most-polluted-cities-in-india" className="text-emerald-400 underline">the most polluted cities now</Link>.
          </p>
        </section>

        <p className="text-sm text-gray-400">Readings: CPCB via data.gov.in. Past readings used to build and test the forecast: CPCB network via OpenAQ.</p>
      </main>
      <Footer />
    </div>
  );
}
