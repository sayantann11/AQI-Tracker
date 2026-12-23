import type { Metadata } from 'next';
import Link from '@/components/Link';
import { Navigation } from '@/components/Navigation';
import { Footer } from '@/components/Footer';
import { ArrowLeft, Share2 } from 'lucide-react';
import { getSiteUrl } from '@/lib/site';
import { getLatestData } from '@/lib/server/live';
import { rankStations, cityAverages, newestReading, type RankedStation } from '@/lib/aqi/ranking';
import { findStation } from '@/lib/places';
import { stationPath, CITY_ROUTE } from '@/lib/localities';
import { stationSearchName } from '@/lib/station-label';

/** Rendered per request so the ranking always uses the newest copy of the feed. */
export const dynamic = 'force-dynamic';

const siteUrl = getSiteUrl();
const pageUrl = `${siteUrl}/most-polluted-areas-today`;
const title = 'Most Polluted Areas in Delhi NCR Today: Live AQI Ranking';
const description =
  'Live ranking of the most and least polluted areas in Delhi, Gurugram, Noida, Ghaziabad and Faridabad, from official CPCB stations, updated hourly. See PM2.5, AQI and how many cigarettes the air equals.';

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: pageUrl },
  openGraph: {
    title,
    description,
    url: pageUrl,
    type: 'website',
    images: [{ url: `${siteUrl}/api/card?k=city&id=delhi&format=og`, width: 1200, height: 630 }],
  },
  twitter: { card: 'summary_large_image', title, description },
};

function istTime(iso: string | null): string | null {
  if (!iso) return null;
  const t = Date.parse(iso);
  if (!Number.isFinite(t)) return null;
  return new Date(t).toLocaleString('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
    day: 'numeric',
    month: 'short',
    timeZone: 'Asia/Kolkata',
  });
}

function hrefFor(r: RankedStation): string | null {
  const meta = findStation(r.id);
  return meta ? stationPath(meta) : null;
}

function place(r: RankedStation): string {
  const meta = findStation(r.id);
  if (meta) return stationSearchName(meta);
  return r.city === 'Delhi' ? r.name : `${r.name}, ${r.city}`;
}

function StationTable({ rows, start, caption }: { rows: RankedStation[]; start: number; caption: string }) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-white/10">
      <table className="w-full text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead className="bg-white/5 text-gray-400 text-xs uppercase tracking-wide">
          <tr>
            <th scope="col" className="px-4 py-3 text-left">#</th>
            <th scope="col" className="px-4 py-3 text-left">Area</th>
            <th scope="col" className="px-4 py-3 text-right">PM2.5 (µg/m³)</th>
            <th scope="col" className="px-4 py-3 text-right">AQI</th>
            <th scope="col" className="px-4 py-3 text-right">Cigarettes</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => {
            const href = hrefFor(r);
            return (
              <tr key={r.id} className="border-t border-white/10 text-gray-200">
                <td className="px-4 py-3 text-gray-400">{start + i}</td>
                <td className="px-4 py-3 font-semibold text-white">
                  {href ? (
                    <Link href={href} className="hover:text-emerald-400">
                      {place(r)}
                    </Link>
                  ) : (
                    place(r)
                  )}
                </td>
                <td className="px-4 py-3 text-right tabular-nums">{r.pm25}</td>
                <td className="px-4 py-3 text-right tabular-nums">
                  {r.aqi} <span className="text-gray-400 text-xs">{r.categoryLabel}</span>
                </td>
                <td className="px-4 py-3 text-right tabular-nums">{r.cigarettes.toFixed(1)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export default async function MostPollutedAreasPage() {
  const data = await getLatestData().catch(() => null);
  const ranked = data ? rankStations(data.stations) : [];
  const worst = ranked.slice(0, 10);
  const cleanest = ranked.slice(-5).reverse();
  const cities = cityAverages(ranked);
  const updated = istTime(newestReading(ranked));
  const top = worst[0];
  const topCity = cities[0];

  const shareText = top
    ? `Most polluted spot in Delhi NCR right now: ${place(top)}, PM2.5 ${top.pm25} (about ${Math.round(top.cigarettes)} cigarettes' worth of air). Check your area: ${pageUrl}`
    : `Live ranking of the most polluted areas in Delhi NCR: ${pageUrl}`;

  const faqs = [
    {
      q: 'Which is the most polluted area in Delhi today?',
      a: top
        ? `At the latest reading (${updated ?? 'this hour'}), ${place(top)} has the highest PM2.5 in Delhi NCR at ${top.pm25} µg/m³, an AQI of ${top.aqi}. The ranking updates every hour from official CPCB stations.`
        : 'The ranking updates every hour from official CPCB stations. Live readings are loading; please check again in a minute.',
    },
    {
      q: 'Which city in NCR has the worst air right now?',
      a: topCity
        ? `${topCity.city} has the highest average PM2.5 right now, ${topCity.avgPm25} µg/m³ across ${topCity.stations} station${topCity.stations === 1 ? '' : 's'}. Cities with few stations can swing more from hour to hour.`
        : 'City averages appear here once live readings load.',
    },
    {
      q: 'Why is the list ranked by PM2.5 and not AQI?',
      a: "PM2.5 is the pollutant that drives Delhi's winter AQI and does the most harm to health. Ranking by measured PM2.5 also keeps a station whose AQI is set by a single gas reading from jumping to the top or bottom.",
    },
    {
      q: 'How is the cigarette number worked out?',
      a: 'We use the Berkeley Earth rule of thumb: breathing 22 µg/m³ of PM2.5 for a full day is roughly as harmful as smoking one cigarette. CPCB readings are averages of roughly the last 24 hours, refreshed every hour, so the number is close to what a full day outdoors in that air would mean.',
    },
  ];

  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'WebPage',
      name: title,
      url: pageUrl,
      inLanguage: 'en-IN',
      isPartOf: { '@type': 'WebSite', name: 'AirScope India', url: siteUrl },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: siteUrl },
        { '@type': 'ListItem', position: 2, name: 'Most polluted areas today', item: pageUrl },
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
      {jsonLd.map((j, i) => (
        <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(j) }} />
      ))}

      <Navigation />

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-gray-400">
          <Link href="/" className="hover:text-emerald-400 flex items-center gap-1">
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Home</span>
          </Link>
          <span>/</span>
          <span className="text-white font-medium">Most polluted areas today</span>
        </nav>

        <header className="space-y-3">
          <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
            Most Polluted Areas in Delhi NCR Today
          </h1>
          <p className="text-sm sm:text-base text-gray-300 max-w-3xl leading-relaxed">
            Every official CPCB station in Delhi, Gurugram, Noida, Ghaziabad and Faridabad, ranked by the fine dust (PM2.5)
            in the air right now. {updated ? `Latest readings: ${updated} IST.` : 'Live readings are loading.'}
          </p>
          {top && (
            <a
              href={`https://wa.me/?text=${encodeURIComponent(shareText)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#25D366]/15 hover:bg-[#25D366]/25 border border-[#25D366]/40 text-[#4ade80] text-xs font-semibold transition-colors"
            >
              <Share2 className="w-3.5 h-3.5" />
              Share on WhatsApp
            </a>
          )}
        </header>

        {top && (
          <section aria-labelledby="worst-now" className="rounded-2xl border border-red-500/40 bg-red-500/10 p-6 sm:p-8 space-y-2">
            <h2 id="worst-now" className="text-sm uppercase tracking-wide text-red-300">Worst air right now</h2>
            <p className="text-3xl sm:text-4xl font-extrabold text-white">{place(top)}</p>
            <p className="text-gray-200">
              PM2.5 {top.pm25} µg/m³, AQI {top.aqi} ({top.categoryLabel}). That is about{' '}
              <strong className="text-white">{Math.round(top.cigarettes)} cigarettes</strong> if you breathed it all day.
            </p>
          </section>
        )}

        {worst.length > 0 ? (
          <section aria-labelledby="top10" className="space-y-4">
            <h2 id="top10" className="text-2xl font-bold text-white">10 most polluted areas right now</h2>
            <StationTable rows={worst} start={1} caption="Ten stations with the highest PM2.5" />
          </section>
        ) : (
          <p className="text-gray-300">
            Live station readings are taking longer than usual. Please refresh in a minute, or see the{' '}
            <Link href="/delhi" className="text-emerald-400 hover:underline">Delhi live map</Link>.
          </p>
        )}

        {cities.length > 0 && (
          <section aria-labelledby="cities" className="space-y-4">
            <h2 id="cities" className="text-2xl font-bold text-white">NCR cities ranked</h2>
            <div className="overflow-x-auto rounded-2xl border border-white/10">
              <table className="w-full text-sm">
                <thead className="bg-white/5 text-gray-400 text-xs uppercase tracking-wide">
                  <tr>
                    <th scope="col" className="px-4 py-3 text-left">City</th>
                    <th scope="col" className="px-4 py-3 text-right">Average PM2.5</th>
                    <th scope="col" className="px-4 py-3 text-right">Stations</th>
                    <th scope="col" className="px-4 py-3 text-right">Cigarettes</th>
                  </tr>
                </thead>
                <tbody>
                  {cities.map((c) => (
                    <tr key={c.city} className="border-t border-white/10 text-gray-200">
                      <td className="px-4 py-3 font-semibold text-white">
                        {CITY_ROUTE[c.city as keyof typeof CITY_ROUTE] ? (
                          <Link href={`/${CITY_ROUTE[c.city as keyof typeof CITY_ROUTE]}`} className="hover:text-emerald-400">
                            {c.city}
                          </Link>
                        ) : (
                          c.city
                        )}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums">{c.avgPm25}</td>
                      <td className="px-4 py-3 text-right tabular-nums">{c.stations}</td>
                      <td className="px-4 py-3 text-right tabular-nums">{c.cigarettes.toFixed(1)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-xs text-gray-400">A city with only a few stations can move a lot from hour to hour.</p>
          </section>
        )}

        {cleanest.length > 0 && (
          <section aria-labelledby="cleanest" className="space-y-4">
            <h2 id="cleanest" className="text-2xl font-bold text-white">5 least polluted stations right now</h2>
            <StationTable rows={cleanest} start={1} caption="Five stations with the lowest PM2.5" />
            <p className="text-xs text-gray-400">
              A single reading far below its neighbours can be a station fault. Compare with nearby stations before relying on it.
            </p>
          </section>
        )}

        <section aria-labelledby="faq" className="space-y-4">
          <h2 id="faq" className="text-2xl font-bold text-white">Questions</h2>
          <div className="space-y-4">
            {faqs.map((f) => (
              <div key={f.q} className="rounded-xl border border-white/10 p-4">
                <h3 className="font-semibold text-white">{f.q}</h3>
                <p className="text-sm text-gray-300 mt-1 leading-relaxed">{f.a}</p>
              </div>
            ))}
          </div>
          <p className="text-sm text-gray-300">
            Also see the <Link href="/grap" className="text-emerald-400 hover:underline">GRAP stage today</Link> and the{' '}
            <Link href="/air-purifiers" className="text-emerald-400 hover:underline">air purifier guide</Link>.
          </p>
        </section>
      </main>

      <Footer />
    </div>
  );
}
