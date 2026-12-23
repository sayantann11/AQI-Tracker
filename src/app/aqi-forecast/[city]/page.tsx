import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from '@/components/Link';
import { Navigation } from '@/components/Navigation';
import { Footer } from '@/components/Footer';
import { FORECAST_CAPTION, ForecastSource } from '@/components/TenDayForecast';
import { TenDayChart } from '@/components/TenDayChart';
import { FORECAST_META } from '@/lib/aqi/ten-day';
import { cleanestHours, clockLabel, dirtiestHour, spanLabel } from '@/lib/aqi/hours';
import { getAQICategory } from '@/lib/aqi/category';
import { cityHours } from '@/lib/city-hours';
import { FORECAST_CITIES, forecastCity, forecastRecord, type ForecastCity, type ForecastRecord } from '@/lib/forecast-cities';
import { stationPath } from '@/lib/localities';
import { CITY_CENTERS, findStation, shareQuery } from '@/lib/places';
import { cityStationsTenDay, cityTenDay } from '@/lib/server/ten-day';
import { getSiteUrl } from '@/lib/site';
import { stationSearchName } from '@/lib/station-label';
import { fullDay, outlookSentences, tomorrowSentences } from '@/lib/ten-day-text';
import { longDate } from '@/lib/year-in-air';

/** Rendered per request from the newest readings, never an old saved page. */
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const siteUrl = getSiteUrl();

interface Props {
  params: { city: string };
}

const searchName = (c: ForecastCity) => (c.key === 'gurugram' ? 'Gurugram (Gurgaon)' : c.name);

export function generateMetadata({ params }: Props): Metadata {
  const city = forecastCity(params.city);
  if (!city) return {};
  const url = `${siteUrl}/aqi-forecast/${city.key}`;
  const title = `${searchName(city)} AQI Tomorrow: 10-Day Forecast`;
  const description = `What the AQI in ${city.name} should be tomorrow and on each of the next 10 days, with the likely range, from live CPCB readings and wind, rain and smoke forecasts. See how often it was right.`;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      url,
      type: 'website',
      images: [{ url: `${siteUrl}/api/card?${shareQuery({ kind: 'city', id: city.key })}&format=og`, width: 1200, height: 630 }],
    },
    twitter: { card: 'summary_large_image', title, description },
  };
}

/** The part of the day pattern that fits the month. October has too few readings of its own and uses winter. */
function hoursFor(key: string, date: string): number[] | undefined {
  const h = cityHours(key);
  const month = Number(date.slice(5, 7));
  return month >= 3 && month <= 6 ? h?.summer : month >= 7 && month <= 9 ? h?.rain : h?.winter;
}

function hoursSentence(name: string, hours: number[]): string {
  const day = hours.reduce((a, b) => a + b, 0) / 24;
  const best = cleanestHours(hours);
  const worst = dirtiestHour(hours);
  const off = (v: number) => Math.round(Math.abs(v / day - 1) * 20) * 5;
  const morning = Math.round((hours[6] + hours[7] + hours[8]) / 3);
  const early = morning > day * 1.07 ? `about ${off(morning)}% above it` : morning < day * 0.93 ? `about ${off(morning)}% below it` : 'close to it';
  return `At this time of year PM2.5 in ${name} is usually lowest from ${spanLabel(best)}, about ${off(best.pm25)}% below the day's average, and highest around ${clockLabel(worst)}, about ${off(hours[worst])}% above it. The early morning, 6 to 9 am, is ${early}.`;
}

function Accuracy({ r }: { r: ForecastRecord }) {
  return (
    <table className="w-full max-w-2xl text-left tabular-nums">
      <caption className="sr-only">How far off the forecast was, by days ahead</caption>
      <thead className="text-sm text-gray-400">
        <tr>
          <th scope="col" className="py-2 pr-3 font-normal">Days ahead</th>
          <th scope="col" className="py-2 pr-3 text-right font-normal">Average error</th>
          <th scope="col" className="py-2 pr-3 text-right font-normal">If nothing changed</th>
          <th scope="col" className="py-2 text-right font-normal">Within one category</th>
        </tr>
      </thead>
      <tbody>
        {[1, 2, 3, 4, 5, 7, 10].map((d) => (
          <tr key={d} className="border-t border-white/10">
            <th scope="row" className="py-2.5 pr-3 text-left font-semibold text-white">{d === 1 ? '1 (tomorrow)' : d}</th>
            <td className="py-2.5 pr-3 text-right text-gray-200">{r.error[d - 1]}</td>
            <td className="py-2.5 pr-3 text-right text-gray-400">{r.unchanged[d - 1]}</td>
            <td className="py-2.5 text-right text-gray-200">{r.near[d - 1]}%</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export default async function CityForecastPage({ params }: Props) {
  const city = forecastCity(params.city);
  if (!city) notFound();
  const { key, name } = city;
  const url = `${siteUrl}/aqi-forecast/${key}`;
  const [f, monitors] = await Promise.all([cityTenDay(key), cityStationsTenDay(key)]);
  const record = forecastRecord(key);
  const ncr = key in CITY_CENTERS || key === 'greater-noida';

  const areas = monitors
    .map(({ station, forecast }) => {
      const known = findStation(station.id);
      return { id: station.id, name: known ? stationSearchName(known) : station.name, href: known ? stationPath(known) : null, now: forecast.now, tomorrow: forecast.days[0] };
    })
    .sort((a, b) => a.tomorrow.aqi - b.tomorrow.aqi || a.now - b.now);

  const testSpan = `${longDate(FORECAST_META.testedFrom)} and ${longDate(FORECAST_META.testedTo)} ${FORECAST_META.testedTo.slice(0, 4)}`;
  const tested = record.own
    ? `On ${record.days} test days between ${testSpan}, the ${name} forecast for tomorrow was in the right category ${record.same[0]}% of the time and at most one category off ${record.near[0]}% of the time.`
    : `On ${FORECAST_META.testDays} test days between ${testSpan}, city forecasts for tomorrow were in the right category ${record.same[0]}% of the time and at most one category off ${record.near[0]}% of the time.`;
  const farAhead = `By day 10 the average error was ${record.error[9]} AQI points, against ${record.unchanged[9]} if you simply assume that the AQI stays as it is.`;
  const hours = f && hoursFor(key, f.days[0].date);
  const wetDay = f?.days.find((d) => d.rain >= 2);

  const faqs = [
    ...(f
      ? [
          { q: `What will be the AQI in ${name} tomorrow?`, a: tomorrowSentences(name, f).join(' ') },
          { q: `When will the AQI improve in ${name}?`, a: outlookSentences(name, f).join(' ') },
        ]
      : []),
    {
      q: `Is there a 15-day AQI forecast for ${name}?`,
      a: `We stop at 10 days, because weather forecasts lose most of their skill after that. ${farAhead} A figure for day 15 would be close to a guess, wherever you find it.`,
    },
    { q: 'How accurate is this AQI forecast?', a: `${tested} ${farAhead}` },
    {
      q: 'Is this an official forecast?',
      a: 'No. It is worked out by AirScope from official CPCB readings and public weather and smoke forecasts. For health or legal decisions, use the bulletins of CPCB and your state pollution board.',
    },
  ];

  const jsonLd = [
    { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faqs.map((q) => ({ '@type': 'Question', name: q.q, acceptedAnswer: { '@type': 'Answer', text: q.a } })) },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: siteUrl },
        { '@type': 'ListItem', position: 2, name: 'AQI forecast', item: `${siteUrl}/aqi-forecast` },
        { '@type': 'ListItem', position: 3, name: `${name} AQI forecast`, item: url },
      ],
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#090d12]">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <Navigation />
      <main className="flex-1 w-full max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-14">
        <header className="space-y-4">
          <nav aria-label="Breadcrumb" className="text-sm text-gray-400">
            <Link href="/aqi-forecast" className="hover:text-emerald-400 underline">AQI forecast</Link> / {name}
          </nav>
          <h1 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight text-balance">{searchName(city)} AQI tomorrow and for the next 10 days</h1>
          {f ? (
            <p className="text-lg text-gray-300 max-w-2xl leading-relaxed">{tomorrowSentences(name, f).join(' ')}</p>
          ) : (
            <p className="text-lg text-gray-300 max-w-2xl leading-relaxed">
              The forecast needs readings from {name}&apos;s monitors, and none are coming in right now. Please try again in an hour, or see{' '}
              <Link href={`/${key}`} className="text-emerald-400 underline">the {name} page</Link>.
            </p>
          )}
        </header>

        {f && (
          <section aria-labelledby="days" className="space-y-5">
            <h2 id="days" className="text-2xl font-bold text-white">{name} AQI forecast, day by day</h2>
            <TenDayChart days={f.days} caption={FORECAST_CAPTION} />
            <p className="text-sm text-gray-400 leading-relaxed max-w-2xl"><ForecastSource /></p>
          </section>
        )}

        {f && (
          <section aria-labelledby="improve" className="space-y-4 max-w-2xl">
            <h2 id="improve" className="text-2xl font-bold text-white">{f.now > 100 ? `When will the AQI improve in ${name}?` : `Will the air in ${name} stay clean?`}</h2>
            <p className="text-gray-300 leading-relaxed">{outlookSentences(name, f).join(' ')}</p>
            <p className="text-gray-300 leading-relaxed">
              Wind and rain decide most of this.{' '}
              {wetDay ? `Rain is expected on ${fullDay(wetDay.date)}, about ${Math.round(wetDay.rain)} mm.` : 'No real rain is expected in the next 10 days.'}{' '}
              Treat days 6 to 10 as a rough guide.
            </p>
            {ncr && (
              <p className="text-gray-300 leading-relaxed">
                The government&apos;s Air Quality Early Warning System has{' '}
                <a href="https://ews.tropmet.res.in/10_days_forecast.php" target="_blank" rel="noopener noreferrer" className="text-emerald-400 underline">its own 10-day outlook for Delhi</a>.
                Pollution curbs follow the official forecasts, not ours: see{' '}
                <Link href="/grap" className="text-emerald-400 underline">the GRAP stage in force</Link>.
              </p>
            )}
          </section>
        )}

        {hours && (
          <section aria-labelledby="hours" className="space-y-3 max-w-2xl">
            <h2 id="hours" className="text-2xl font-bold text-white">Tomorrow morning, afternoon and night</h2>
            <p className="text-gray-300 leading-relaxed">
              {hoursSentence(name, hours)} <Link href="/what-time-is-aqi-lowest" className="text-emerald-400 underline">What time the AQI is lowest</Link>
            </p>
          </section>
        )}

        {areas.length > 1 && (
          <section aria-labelledby="areas" className="space-y-4">
            <h2 id="areas" className="text-2xl font-bold text-white">AQI tomorrow by area in {name}</h2>
            <p className="text-gray-400 max-w-2xl">
              One line for each official monitor, cleanest first. Tomorrow&apos;s value is the expected average for the day.
            </p>
            <table className="w-full text-left tabular-nums">
              <caption className="sr-only">AQI now and expected tomorrow at each monitor in {name}</caption>
              <thead className="text-sm text-gray-400">
                <tr>
                  <th scope="col" className="py-2 pr-3 font-normal">Area</th>
                  <th scope="col" className="py-2 pr-3 text-right font-normal">Now</th>
                  <th scope="col" className="py-2 text-right font-normal">Tomorrow</th>
                </tr>
              </thead>
              <tbody>
                {areas.map((a) => (
                  <tr key={a.id} className="border-t border-white/10">
                    <th scope="row" className="py-2.5 pr-3 text-left font-semibold text-white">
                      {a.href ? <Link href={a.href} className="hover:text-emerald-400">{a.name}</Link> : a.name}
                    </th>
                    <td className="py-2.5 pr-3 text-right" style={{ color: getAQICategory(a.now).textColor }}>{a.now}</td>
                    <td className="py-2.5 text-right text-gray-200">
                      <strong style={{ color: a.tomorrow.category.textColor }}>{a.tomorrow.aqi}</strong>
                      <span className="block text-sm text-gray-400">{a.tomorrow.low} to {a.tomorrow.high}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        )}

        <section aria-labelledby="accuracy" className="space-y-4">
          <h2 id="accuracy" className="text-2xl font-bold text-white">How accurate is this forecast?</h2>
          <p className="text-gray-300 leading-relaxed max-w-2xl">{tested} {farAhead}</p>
          <Accuracy r={record} />
          <p className="text-sm text-gray-400 max-w-2xl">
            Errors are in AQI points{record.own ? '' : ', averaged over 38 cities'}. We ran the forecast for days it had never seen, with the weather forecasts available that morning, and compared it with what the monitors
            then measured.
          </p>
        </section>

        <section aria-labelledby="questions" className="space-y-8 max-w-2xl">
          <h2 id="questions" className="sr-only">Common questions</h2>
          {faqs.slice(-3).filter((q) => !q.q.startsWith('How accurate')).map((q) => (
            <div key={q.q} className="space-y-2">
              <h3 className="text-xl font-bold text-white">{q.q}</h3>
              <p className="text-gray-300 leading-relaxed">{q.a}</p>
            </div>
          ))}
          <div className="space-y-2">
            <h3 className="text-xl font-bold text-white">How is it worked out?</h3>
            <p className="text-gray-300 leading-relaxed">
              We start from the latest 24-hour averages of PM2.5 and PM10 at each monitor. A formula then says how much they usually change with the
              wind, the depth of the air layer that smoke mixes into, rain, temperature and the time of year. It was fitted on {FORECAST_META.stations} official
              monitors, hour by hour, from January 2025 to December 2026. For the first four days it also uses a forecast of smoke and dust. Gases such
              as ozone are assumed to stay as they are.
            </p>
          </div>
        </section>

        <section aria-labelledby="more" className="space-y-4 border-t border-white/10 pt-8">
          <h2 id="more" className="text-lg font-bold text-white">AQI forecast for other cities</h2>
          <ul className="flex flex-wrap gap-x-5 gap-y-2">
            {FORECAST_CITIES.filter((c) => c.key !== key).slice(0, 15).map((c) => (
              <li key={c.key}><Link href={`/aqi-forecast/${c.key}`} className="text-emerald-400 hover:underline">{c.name}</Link></li>
            ))}
            <li><Link href="/aqi-forecast" className="text-emerald-400 hover:underline">All {FORECAST_CITIES.length} cities</Link></li>
          </ul>
          <p className="text-gray-300">
            <Link href={`/${key}`} className="text-emerald-400 underline">Live AQI in {name}</Link>
          </p>
          <p className="text-sm text-gray-400">
            Readings: CPCB via data.gov.in. Past readings used to build and test the forecast: CPCB network via OpenAQ.
          </p>
        </section>
      </main>
      <Footer />
    </div>
  );
}
