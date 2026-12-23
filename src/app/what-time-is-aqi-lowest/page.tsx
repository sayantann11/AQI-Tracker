import type { Metadata } from 'next';
import Link from '@/components/Link';
import { Navigation } from '@/components/Navigation';
import { Footer } from '@/components/Footer';
import { HoursChart } from '@/components/HoursChart';
import { cleanestHours, clockLabel, dirtiestHour, shortSpan, spanLabel } from '@/lib/aqi/hours';
import { CITY_HOURS, HOURS_META, cityHours, seasonSentence, type CityHours } from '@/lib/city-hours';
import { articleDates } from '@/lib/page-dates';
import { getSiteUrl } from '@/lib/site';
import { bestMonth, longDate, monthName, worstMonth, yearFor } from '@/lib/year-in-air';

const siteUrl = getSiteUrl();
const url = `${siteUrl}/what-time-is-aqi-lowest`;

const delhi = cityHours('delhi')!;
const best = cleanestHours(delhi.winter);
const worst = dirtiestHour(delhi.winter);
const delhiYear = yearFor('delhi')!;
const total = CITY_HOURS.length;

const title = `What Time Is AQI Lowest? Delhi and ${total - 1} Cities by Hour`;
const description = `In Delhi the winter air is usually cleanest from ${spanLabel(best)} and worst around ${clockLabel(worst)}. See the best and worst hours for ${total} Indian cities, from official 2026 readings.`;

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: url },
  openGraph: { title, description, url, type: 'article' },
  twitter: { card: 'summary', title, description },
};

const BIG = ['delhi', 'mumbai', 'bengaluru', 'kolkata', 'hyderabad', 'chennai', 'pune', 'ahmedabad', 'noida', 'gurugram', 'ghaziabad', 'lucknow', 'jaipur', 'patna']
  .map((k) => cityHours(k)!);

const count = (test: (c: CityHours) => boolean) => CITY_HOURS.filter(test).length;
const afternoon = count((c) => { const { from } = cleanestHours(c.winter); return from >= 12 && from <= 16; });
const nightWorst = count((c) => { const h = dirtiestHour(c.winter); return h >= 19 || h <= 3; });
const eveningBetter = count((c) => c.winter[17] + c.winter[18] + c.winter[19] < c.winter[6] + c.winter[7] + c.winter[8]);
const evening = Math.round((delhi.winter[17] + delhi.winter[18]) / 2);
const extra = Math.round((delhi.winter[7] / best.pm25 - 1) * 10) * 10;
const lowMonth = bestMonth(delhiYear);
const highMonth = worstMonth(delhiYear);

const faqs = [
  {
    q: 'What time is the AQI lowest in Delhi?',
    a: `In winter, usually from ${spanLabel(best)}. PM2.5 averaged ${best.pm25} µg/m³ in those hours in ${HOURS_META.year}, against ${delhi.winter[worst]} around ${clockLabel(worst)}.`,
  },
  {
    q: 'Is the AQI lower at night?',
    a: `No, not in winter. PM2.5 peaked between 7 pm and 4 am in ${nightWorst} of ${total} Indian cities. In Delhi the hours around midnight are the worst of the day.`,
  },
  {
    q: 'Is the air better in the morning or in the evening?',
    a: `In winter the early evening is usually better. In Delhi PM2.5 averaged ${delhi.winter[7]} µg/m³ at 7 am and ${evening} between 5 pm and 7 pm. The evening was cleaner than the morning in ${eveningBetter} of ${total} cities.`,
  },
  {
    q: 'Why does the AQI rise at night?',
    a: 'After sunset the ground cools and the air above it stops mixing. Smoke from traffic, cooking, heating and waste fires then stays in a thin layer near the ground until the sun warms it the next day.',
  },
  {
    q: 'Which month is the AQI lowest in Delhi?',
    a: `${monthName(lowMonth)} in ${HOURS_META.year}, with an average PM2.5 of ${delhiYear.months[lowMonth]} µg/m³. ${monthName(highMonth)} was the worst, at ${delhiYear.months[highMonth]}.`,
  },
];

const jsonLd = [
  {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: 'What time is the AQI lowest?',
    description,
    ...articleDates('what-time-is-aqi-lowest'),
    author: { '@type': 'Organization', name: 'AirScope India', url: siteUrl },
    publisher: { '@type': 'Organization', name: 'AirScope India', url: siteUrl },
    mainEntityOfPage: url,
  },
  { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) },
  {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: siteUrl },
      { '@type': 'ListItem', position: 2, name: 'What time is the AQI lowest?', item: url },
    ],
  },
];

function BigCities() {
  return (
    <table className="w-full text-left">
      <caption className="sr-only">Cleanest and worst winter hours in large Indian cities</caption>
      <thead className="text-sm text-gray-400">
        <tr>
          <th scope="col" className="py-2 pr-2 font-normal">City</th>
          <th scope="col" className="py-2 pr-2 font-normal">Cleanest</th>
          <th scope="col" className="py-2 pr-2 font-normal">At 7 am</th>
          <th scope="col" className="py-2 font-normal">Worst</th>
        </tr>
      </thead>
      <tbody>
        {BIG.map((c) => {
          const b = cleanestHours(c.winter);
          const w = dirtiestHour(c.winter);
          return (
            <tr key={c.key} className="border-t border-white/10 align-top tabular-nums">
              <th scope="row" className="py-3 pr-2 text-left font-semibold">
                <Link href={`/${c.key}`} className="text-white hover:text-emerald-400">{c.name}</Link>
              </th>
              <td className="py-3 pr-2"><span className="text-sky-300">{shortSpan(b)}</span><span className="block text-sm text-gray-400">{b.pm25}</span></td>
              <td className="py-3 pr-2 text-gray-200">{c.winter[7]}</td>
              <td className="py-3 text-gray-200">{clockLabel(w)}<span className="block text-sm text-gray-400">{c.winter[w]}</span></td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

export default function LowestAqiTimePage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#090d12]">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <Navigation />
      <main className="flex-1 w-full max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-14">
        <header className="space-y-4">
          <h1 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight text-balance">What time is the AQI lowest?</h1>
          <p className="text-lg text-gray-300 max-w-2xl">
            In winter, usually in the afternoon. In Delhi the air is cleanest from <strong className="text-white">{spanLabel(best)}</strong> and
            worst around {clockLabel(worst)}. The cleanest three hours fell between noon and 7 pm in {afternoon} of {total} Indian cities.
          </p>
        </header>

        <section aria-labelledby="delhi" className="space-y-5">
          <h2 id="delhi" className="text-2xl font-bold text-white">A winter day in Delhi, hour by hour</h2>
          <HoursChart hours={delhi.winter} caption={`Average PM2.5 at ${delhi.stations} official monitors in January, February, November and December ${HOURS_META.year}, µg/m³.`} />
          <p className="text-gray-300 leading-relaxed max-w-2xl">
            PM2.5 averages {best.pm25} µg/m³ from {spanLabel(best)} and climbs to {delhi.winter[worst]} by {clockLabel(worst)}. At 7 am it is
            still {delhi.winter[7]}, so a morning walk means breathing about {extra}% more PM2.5 than the same walk in mid-afternoon.
          </p>
        </section>

        <section aria-labelledby="when" className="space-y-4 max-w-2xl">
          <h2 id="when" className="text-2xl font-bold text-white">When to walk or open the windows</h2>
          <p className="text-gray-300 leading-relaxed">
            <strong className="text-white">November to February:</strong> mid-afternoon. If you can only go in the morning, late morning is
            better than dawn: Delhi drops from {delhi.winter[9]} at 9 am to {delhi.winter[12]} by noon.
          </p>
          <p className="text-gray-300 leading-relaxed">
            <strong className="text-white">March to June:</strong> PM2.5 is still lowest in the afternoon across the north, which is also the
            hottest part of the day. Early evening is a good compromise in Delhi, with {delhi.summer![18]} µg/m³ at 6 pm against {delhi.summer![7]} at 7 am.
          </p>
          <p className="text-gray-300 leading-relaxed">
            <strong className="text-white">July to September:</strong> rain keeps the air cleaner all day, and the hour matters less.
          </p>
          <p className="text-gray-300 leading-relaxed">
            These are averages. On a bad day the afternoon can still be unhealthy, so check <Link href="/" className="text-emerald-400 underline">the live reading</Link> before you go out.
          </p>
        </section>

        <section aria-labelledby="big" className="space-y-4">
          <h2 id="big" className="text-2xl font-bold text-white">Best and worst hours in the big cities</h2>
          <BigCities />
          <p className="text-sm text-gray-400">Winter averages of PM2.5, µg/m³. India&apos;s daily limit is 60.</p>
        </section>

        <section aria-labelledby="questions" className="space-y-8 max-w-2xl">
          <h2 id="questions" className="sr-only">Common questions</h2>
          <div className="space-y-2">
            <h3 className="text-xl font-bold text-white">Is the AQI lower at night?</h3>
            <p className="text-gray-300 leading-relaxed">{faqs[1].a}</p>
          </div>
          <div className="space-y-2">
            <h3 className="text-xl font-bold text-white">Is the air better in the morning or in the evening?</h3>
            <p className="text-gray-300 leading-relaxed">{faqs[2].a}</p>
          </div>
          <div className="space-y-2">
            <h3 className="text-xl font-bold text-white">Why does the AQI rise at night and fall in the afternoon?</h3>
            <p className="text-gray-300 leading-relaxed">
              {faqs[3].a} By afternoon the warm air rises and mixes with cleaner air above.{' '}
              <a href="https://repository.ias.ac.in/133357" target="_blank" rel="noopener noreferrer" className="text-emerald-400 underline">A study of winter air in Delhi</a>{' '}
              found that in December, PM2.5 fell by 14 µg/m³ for every 100 metres that this mixed layer grew.
            </p>
          </div>
          <div className="space-y-2">
            <h3 className="text-xl font-bold text-white">Why doesn&apos;t the AQI on my app drop in the afternoon?</h3>
            <p className="text-gray-300 leading-relaxed">
              India&apos;s official AQI uses the average of the last 24 hours for PM2.5 and PM10, so it moves slowly. Apps that show the last
              hour swing much more. For a walk in the next hour, look at the PM2.5 value and not only the AQI.{' '}
              <Link href="/learn/how-aqi-is-calculated" className="text-emerald-400 underline">How the AQI is calculated</Link>
            </p>
          </div>
          <div className="space-y-2">
            <h3 className="text-xl font-bold text-white">Which month is the AQI lowest in Delhi?</h3>
            <p className="text-gray-300 leading-relaxed">
              {faqs[4].a} <Link href="/year-in-air-2026/delhi" className="text-emerald-400 underline">Delhi&apos;s {HOURS_META.year}, month by month</Link>
            </p>
          </div>
          <div className="space-y-2">
            <h3 className="text-xl font-bold text-white">What about the rest of the year?</h3>
            <p className="text-gray-300 leading-relaxed">
              In Delhi: {seasonSentence('summer', delhi.summer!)} {seasonSentence('rain', delhi.rain!)}
            </p>
          </div>
        </section>

        <section aria-labelledby="all" className="space-y-4">
          <h2 id="all" className="text-2xl font-bold text-white">All {total} cities</h2>
          <p className="text-gray-400 max-w-2xl">
            The cleanest three hours of a winter day, with the average PM2.5 in µg/m³. Open a city for its live AQI and its own chart.
          </p>
          <ul className="grid sm:grid-cols-2 sm:gap-x-10">
            {CITY_HOURS.map((c) => {
              const b = cleanestHours(c.winter);
              return (
                <li key={c.key} className="flex items-baseline gap-3 border-t border-white/10 py-2 tabular-nums">
                  <Link href={`/${c.key}`} className="flex-1 min-w-0 text-white hover:text-emerald-400">{c.name}</Link>
                  <span className="text-sky-300">{shortSpan(b)}</span>
                  <span className="w-8 text-right text-gray-400">{b.pm25}</span>
                </li>
              );
            })}
          </ul>
        </section>

        <section aria-labelledby="method" className="space-y-3 border-t border-white/10 pt-8 text-sm text-gray-300 leading-relaxed max-w-2xl">
          <h2 id="method" className="text-lg font-bold text-white">How this is worked out</h2>
          <p>
            We took the hourly PM2.5 readings of {HOURS_META.stations} official monitors from 1 January to {longDate(HOURS_META.end)} {HOURS_META.year}. A monitor counts
            if it has at least 40 winter days and shows the same daily pattern on odd and even days, which rules out faulty ones. A
            city&apos;s pattern is the median of its monitors. Many cities have only one, so their pattern is that of one spot.
          </p>
          <p>
            Source: CPCB network, via the{' '}
            <a href="https://openaq.org" target="_blank" rel="noopener noreferrer" className="text-emerald-400 underline">OpenAQ</a> archive, which is missing some days.
          </p>
        </section>
      </main>
      <Footer />
    </div>
  );
}
