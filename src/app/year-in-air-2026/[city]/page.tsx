import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Navigation } from '@/components/Navigation';
import { Footer } from '@/components/Footer';
import { YearShare } from '@/components/YearShare';
import { YearMethod } from '@/components/YearMethod';
import { getSiteUrl } from '@/lib/site';
import {
  bestMonth, defaultRival, longDate, monthName, overPercent, pmColor, versusLine, worstMonth, yearFor, yearShareText, YEAR_CITIES,
} from '@/lib/year-in-air';

export const dynamicParams = false;
export const generateStaticParams = () => YEAR_CITIES.map((c) => ({ city: c.key }));

interface Props {
  params: { city: string };
}

export function generateMetadata({ params }: Props): Metadata {
  const c = yearFor(params.city);
  if (!c) return {};
  const url = `${getSiteUrl()}/year-in-air-2026/${c.key}`;
  const cigs = c.cigarettes.toLocaleString('en-IN');
  const title = `${c.name} Air Pollution 2026: ${cigs} Cigarettes' Worth of Air`;
  const description = `${c.name}'s year in air: average PM2.5 ${Math.round(c.avg)} µg/m³, worst day ${longDate(c.worst[0])}, ${overPercent(c)}% of days over India's limit. From official station readings.`;
  const image = { url: `${getSiteUrl()}/api/year-card?city=${c.key}&format=og`, width: 1200, height: 630, alt: title };
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { title: `${c.name}: ${cigs} cigarettes' worth of air in 2026`, description, url, type: 'website', images: [image] },
    twitter: { card: 'summary_large_image', title, description, images: [image.url] },
  };
}

export default function YearCityPage({ params }: Props) {
  const c = yearFor(params.city);
  if (!c) notFound();
  const pageUrl = `${getSiteUrl()}/year-in-air-2026/${c.key}`;
  const max = Math.max(...c.months);
  const cigs = c.cigarettes.toLocaleString('en-IN');
  const perDay = (c.avg / 22).toFixed(1);
  const rivals = [...YEAR_CITIES]
    .filter((r) => r.key !== c.key)
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((r) => ({ key: r.key, name: r.name, cigarettes: r.cigarettes, line: versusLine(c, r) }));
  const inState = YEAR_CITIES.filter((r) => r.state === c.state && r.key !== c.key);
  const facts = [
    { big: longDate(c.worst[0]), small: `Worst day we have a reading for. PM2.5 averaged ${c.worst[1]} µg/m³, about ${Math.round(c.worst[1] / 22)} cigarettes in one day.` },
    { big: longDate(c.best[0]), small: `Cleanest day, at ${c.best[1]} µg/m³.` },
    { big: `${c.over} of ${c.days} days`, small: `went over India's daily limit of 60 µg/m³.` },
    { big: `#${c.rank} of ${YEAR_CITIES.length}`, small: 'among Indian cities with enough readings this year, most polluted first.' },
  ];
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: getSiteUrl() },
      { '@type': 'ListItem', position: 2, name: 'Year in Air 2026', item: `${getSiteUrl()}/year-in-air-2026` },
      { '@type': 'ListItem', position: 3, name: c.name, item: pageUrl },
    ],
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#0c0a09]">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <Navigation />
      <main className="flex-1 w-full max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-14">
        <header className="space-y-4">
          <Link href="/year-in-air-2026" className="text-sm text-orange-300 hover:underline">Year in Air 2026</Link>
          <h1 className="text-4xl sm:text-6xl font-extrabold text-white tracking-tight text-balance">
            Breathing {c.name}&apos;s air this year was like smoking{' '}
            <span className="text-orange-300">{cigs} cigarettes</span>
          </h1>
          <p className="text-lg text-stone-300 max-w-2xl">
            That is about {perDay} a day, for anyone outdoors, smoker or not. PM2.5, the fine dust that reaches the lungs and blood,
            averaged {Math.round(c.avg)} µg/m³.
          </p>
        </header>

        <figure className="space-y-4">
          <figcaption className="text-stone-300">
            Average PM2.5 each month. The longer the cigarette, the worse the air. {monthName(worstMonth(c))} was the worst and{' '}
            {monthName(bestMonth(c))} the cleanest.
          </figcaption>
          <ol className="flex items-end justify-between gap-1 sm:gap-3">
            {c.months.map((m, i) => (
              <li key={i} className="flex-1 max-w-12 flex flex-col items-center text-xs sm:text-sm">
                <span className="text-stone-200 tabular-nums mb-1">{m}</span>
                <span aria-hidden="true" className="w-3/5 h-2 rounded-t" style={{ backgroundColor: pmColor(m) }} />
                <span aria-hidden="true" className="w-3/5 bg-stone-100" style={{ height: `${Math.max(8, Math.round((m / max) * 220))}px` }} />
                <span aria-hidden="true" className="w-3/5 h-6 rounded-b bg-[#c98f52]" />
                <span className="mt-2 text-stone-400">
                  <span className="sr-only">{monthName(i)}</span>
                  <span aria-hidden="true">{monthName(i).slice(0, 3)}</span>
                </span>
              </li>
            ))}
          </ol>
        </figure>

        <dl className="grid sm:grid-cols-2 gap-x-10 gap-y-8">
          {facts.map((f) => (
            <div key={f.big} className="flex flex-col-reverse justify-end">
              <dt className="text-stone-300 mt-1">{f.small}</dt>
              <dd className="text-3xl font-bold text-white">{f.big}</dd>
            </div>
          ))}
        </dl>

        <YearShare
          cityKey={c.key}
          cityName={c.name}
          cigarettes={c.cigarettes}
          shareText={yearShareText(c, pageUrl)}
          pageUrl={pageUrl}
          rivals={rivals}
          defaultRivalKey={defaultRival(c.key).key}
        />

        <nav aria-label="More" className="space-y-4">
          <p>
            <Link href={`/${c.key}`} className="text-lg text-orange-300 hover:underline">See {c.name}&apos;s air right now →</Link>
          </p>
          {inState.length > 0 && (
            <div className="space-y-3">
              <h2 className="text-lg font-bold text-white">Other cities in {c.state}</h2>
              <ul className="flex flex-wrap gap-x-5 gap-y-2">
                {inState.map((r) => (
                  <li key={r.key}>
                    <Link href={`/year-in-air-2026/${r.key}`} prefetch={false} className="text-stone-200 hover:text-orange-300 underline decoration-stone-600 underline-offset-4">
                      {r.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </nav>

        <YearMethod days={c.days} />
      </main>
      <Footer />
    </div>
  );
}
