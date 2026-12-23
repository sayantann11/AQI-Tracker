import type { Metadata } from 'next';
import Link from 'next/link';
import { Share2 } from 'lucide-react';
import { Navigation } from '@/components/Navigation';
import { Footer } from '@/components/Footer';
import { getIndiaRanking } from '@/lib/server/cities';
import { rankStates, type IndiaCityRow } from '@/lib/aqi/india-ranking';
import { getSiteUrl } from '@/lib/site';

/** Rendered per request so the ranking always uses the newest copy of the feed. */
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const siteUrl = getSiteUrl();
const pageUrl = `${siteUrl}/most-polluted-cities-in-india`;
const title = 'Most Polluted Cities in India Today: Live AQI Ranking';
const description =
  'Which Indian city has the worst air right now? Every city with an official CPCB station ranked by live AQI, with the cleanest cities and states. Updated hourly.';
const image = { url: `${siteUrl}/api/ranking-card`, width: 1200, height: 630, alt: title };

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: pageUrl },
  openGraph: { title, description, url: pageUrl, type: 'website', images: [image] },
  twitter: { card: 'summary_large_image', title, description, images: [image.url] },
};

const names = (rows: IndiaCityRow[]) => rows.map((r) => r.name).join(', ').replace(/, ([^,]*)$/, ' and $1');

function CityTable({ rows, caption }: { rows: IndiaCityRow[]; caption: string }) {
  return (
    <table className="w-full text-sm sm:text-base">
      <caption className="sr-only">{caption}</caption>
      <thead className="text-xs text-gray-400">
        <tr>
          <th scope="col" className="py-2 pr-3 text-left font-normal w-8">#</th>
          <th scope="col" className="py-2 text-left font-normal">City</th>
          <th scope="col" className="py-2 text-right font-normal hidden sm:table-cell">PM2.5 (µg/m³)</th>
          <th scope="col" className="py-2 text-right font-normal hidden sm:table-cell">Cigarettes a day</th>
          <th scope="col" className="py-2 text-right font-normal">AQI</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r, i) => (
          <tr key={r.key} className="border-t border-white/10">
            <td className="py-2.5 pr-3 text-gray-400 tabular-nums">{i + 1}</td>
            <th scope="row" className="py-2.5 text-left font-semibold">
              <Link href={`/${r.key}`} prefetch={false} className="text-white hover:text-emerald-400">{r.name}</Link>
              <span className="block text-xs font-normal text-gray-400">{r.state}</span>
            </th>
            <td className="py-2.5 text-right tabular-nums text-gray-300 hidden sm:table-cell">{r.pm25 ?? '–'}</td>
            <td className="py-2.5 text-right tabular-nums text-gray-300 hidden sm:table-cell">{r.cigarettes ?? '–'}</td>
            <td className="py-2.5 text-right">
              <span className="text-lg font-bold tabular-nums" style={{ color: r.color }}>{r.aqi}</span>
              <span className="block text-xs text-gray-400">{r.category}</span>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export default async function MostPollutedCitiesPage() {
  const rows = await getIndiaRanking();
  const ready = rows.length >= 20;
  const worst = rows.slice(0, 10);
  const cleanest = rows.slice(-10).reverse();
  const states = rankStates(rows);
  const top = ready ? rows[0] : null;
  const newest = rows.reduce((m, r) => Math.max(m, Date.parse(r.lastUpdated) || 0), 0);
  const updated = newest
    ? new Date(newest).toLocaleString('en-IN', { hour: 'numeric', minute: '2-digit', day: 'numeric', month: 'long', timeZone: 'Asia/Kolkata' })
    : null;
  const poor = rows.filter((r) => r.aqi > 200).length;

  const shareText = top
    ? `India's most polluted cities right now:\n${rows.slice(0, 5).map((r, i) => `${i + 1}. ${r.name}: AQI ${r.aqi}`).join('\n')}\n\nWhere is your city? ${pageUrl}`
    : `Live ranking of India's most polluted cities: ${pageUrl}`;

  const faqs = top
    ? [
        {
          q: 'Which is the most polluted city in India today?',
          a: `${top.name} in ${top.state}, with an AQI of ${top.aqi} (${top.category}), from the reading of ${updated} IST. Next are ${names(rows.slice(1, 5))}.`,
        },
        {
          q: 'Which city has the cleanest air in India today?',
          a: `${cleanest[0].name} in ${cleanest[0].state}, with an AQI of ${cleanest[0].aqi}. ${names(cleanest.slice(1, 4))} are also among the cleanest cities reporting now.`,
        },
        {
          q: 'How is a city’s AQI worked out here?',
          a: 'It is the average AQI of the city’s official stations that have reported in the last few hours, the same approach CPCB uses for its daily bulletin. CPCB publishes once a day at 4 pm, so numbers can differ at other times. Many smaller cities have one station, so a single monitor decides their place.',
        },
        {
          q: 'Why is my city missing?',
          a: 'Only cities with an official station that has reported PM2.5 in the last few hours are ranked. Most Indian towns have no such station.',
        },
      ]
    : [];

  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: siteUrl },
        { '@type': 'ListItem', position: 2, name: 'Most polluted cities in India', item: pageUrl },
      ],
    },
    ...(ready
      ? [
          {
            '@context': 'https://schema.org',
            '@type': 'ItemList',
            name: 'Most polluted cities in India right now',
            itemListElement: worst.map((r, i) => ({ '@type': 'ListItem', position: i + 1, name: r.name, url: `${siteUrl}/${r.key}` })),
          },
        ]
      : []),
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#090d12]">
      {jsonLd.map((j, i) => (
        <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(j) }} />
      ))}
      <Navigation />
      <main className="flex-1 w-full max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-14">
        <header className="space-y-4">
          <h1 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight text-balance">Most polluted cities in India today</h1>
          {top ? (
            <p className="text-lg text-gray-300 max-w-2xl">
              <strong className="text-white">{top.name}</strong> has the worst air right now, with an AQI of{' '}
              <strong style={{ color: top.color }}>{top.aqi}</strong>. {poor > 0 ? `${poor} of the ${rows.length} cities reporting are at Poor or worse.` : `${rows.length} cities are reporting.`}{' '}
              Readings are from official CPCB stations, latest at {updated} IST.
            </p>
          ) : (
            <p className="text-lg text-gray-300 max-w-2xl">
              Live readings are taking longer than usual. Please refresh in a minute, or <Link href="/cities" className="text-emerald-400 underline">pick a city</Link>.
            </p>
          )}
          <a
            href={`https://wa.me/?text=${encodeURIComponent(shareText)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#25D366] hover:bg-[#1fbd5a] text-black text-sm font-semibold"
          >
            <Share2 className="w-4 h-4" /> Share on WhatsApp
          </a>
        </header>

        {ready && (
          <>
            <section aria-labelledby="worst" className="space-y-4">
              <h2 id="worst" className="text-2xl font-bold text-white">10 most polluted cities</h2>
              <CityTable rows={worst} caption="Ten Indian cities with the highest AQI" />
            </section>

            <section aria-labelledby="clean" className="space-y-4">
              <h2 id="clean" className="text-2xl font-bold text-white">10 cleanest cities</h2>
              <CityTable rows={cleanest} caption="Ten Indian cities with the lowest AQI" />
              <Link href="/cleanest-cities-in-india" className="inline-block text-emerald-400 underline">See the cleanest cities over all of 2026</Link>
            </section>
          </>
        )}

        <Link href="/year-in-air-2026" className="block rounded-2xl bg-orange-300 hover:bg-orange-200 text-black p-6 sm:p-8 space-y-1">
          <span className="block text-2xl font-extrabold">How many cigarettes did your city breathe in 2026?</span>
          <span className="block">See your city&apos;s whole year of air and send it to a friend →</span>
        </Link>

        {ready && states.length > 0 && (
          <section aria-labelledby="states" className="space-y-4">
            <h2 id="states" className="text-2xl font-bold text-white">States by average AQI</h2>
            <p className="text-sm text-gray-400">States with three or more cities reporting. Each city counts once.</p>
            <table className="w-full text-sm sm:text-base">
              <thead className="text-xs text-gray-400">
                <tr>
                  <th scope="col" className="py-2 text-left font-normal">State</th>
                  <th scope="col" className="py-2 text-left font-normal">Worst city</th>
                  <th scope="col" className="py-2 text-right font-normal">Cities</th>
                  <th scope="col" className="py-2 text-right font-normal">AQI</th>
                </tr>
              </thead>
              <tbody>
                {states.map((s) => (
                  <tr key={s.state} className="border-t border-white/10 text-gray-300">
                    <th scope="row" className="py-2.5 pr-3 text-left font-semibold text-white">{s.state}</th>
                    <td className="py-2.5 pr-3">
                      <Link href={`/${s.worst.key}`} prefetch={false} className="hover:text-emerald-400">{s.worst.name}</Link> ({s.worst.aqi})
                    </td>
                    <td className="py-2.5 text-right tabular-nums">{s.cities}</td>
                    <td className="py-2.5 pl-4 text-right tabular-nums font-bold text-white">{s.aqi}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        )}

        {ready && (
          <section aria-labelledby="all" className="space-y-4">
            <h2 id="all" className="text-2xl font-bold text-white">All {rows.length} cities</h2>
            <details>
              <summary className="cursor-pointer text-emerald-400 hover:underline">Show the full ranking</summary>
              <div className="pt-4"><CityTable rows={rows} caption="All reporting Indian cities by AQI" /></div>
            </details>
          </section>
        )}

        {faqs.length > 0 && (
          <section aria-labelledby="faq" className="space-y-6 max-w-3xl">
            <h2 id="faq" className="text-2xl font-bold text-white">Questions</h2>
            {faqs.map((f) => (
              <div key={f.q} className="space-y-1">
                <h3 className="font-semibold text-white">{f.q}</h3>
                <p className="text-gray-300 leading-relaxed">{f.a}</p>
              </div>
            ))}
          </section>
        )}

        <p className="text-sm text-gray-400">
          Source: CPCB (Central Pollution Control Board) real-time data via data.gov.in. Looking for areas within Delhi NCR? See the{' '}
          <Link href="/most-polluted-areas-today" className="text-emerald-400 underline">Delhi NCR area ranking</Link>.
        </p>
      </main>
      <Footer />
    </div>
  );
}
