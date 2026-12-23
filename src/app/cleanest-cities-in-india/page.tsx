import type { Metadata } from 'next';
import Link from 'next/link';
import { Navigation } from '@/components/Navigation';
import { Footer } from '@/components/Footer';
import { YearMethod } from '@/components/YearMethod';
import { getIndiaRanking } from '@/lib/server/cities';
import { getSiteUrl } from '@/lib/site';
import { YEAR_CITIES, YEAR_META, longDate, pmColor, type YearCity } from '@/lib/year-in-air';

/** Rendered per request so "right now" uses the newest copy of the feed. */
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const siteUrl = getSiteUrl();
const url = `${siteUrl}/cleanest-cities-in-india`;
const clean = [...YEAR_CITIES].reverse();
const top = clean.slice(0, 20);
const list = (names: string[]) => names.join(', ').replace(/, ([^,]*)$/, ' and $1');
const title = 'Cleanest Cities in India 2026 by Air Quality (AQI): Top 20';
const description = `${list(top.slice(0, 3).map((c) => c.name))} had the cleanest air in India in 2026. See the top 20 of ${YEAR_CITIES.length} cities by measured PM2.5, plus the lowest AQI right now.`;

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: url },
  openGraph: { title, description, url, type: 'website' },
  twitter: { card: 'summary', title, description },
};

/** Cities of a few million people or more that have a full year of readings */
const BIG = ['bengaluru', 'chennai', 'mumbai', 'hyderabad', 'pune', 'ahmedabad', 'kolkata', 'surat', 'jaipur', 'lucknow', 'kanpur', 'nagpur', 'indore', 'bhopal', 'patna', 'delhi'];

function Table({ rows, caption, from = 1 }: { rows: YearCity[]; caption: string; from?: number }) {
  return (
    <table className="w-full text-left">
      <caption className="sr-only">{caption}</caption>
      <thead className="text-sm text-gray-400">
        <tr>
          <th scope="col" className="w-10 py-2 font-normal">#</th>
          <th scope="col" className="py-2 font-normal">City</th>
          <th scope="col" className="py-2 text-right font-normal">Days over limit</th>
          <th scope="col" className="py-2 text-right font-normal">PM2.5 (µg/m³)</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((c, i) => (
          <tr key={c.key} className="border-t border-white/10 tabular-nums">
            <td className="py-3 text-gray-400">{from + i}</td>
            <th scope="row" className="py-3 font-semibold">
              <Link href={`/year-in-air-2026/${c.key}`} prefetch={false} className="text-white hover:text-emerald-400">{c.name}</Link>
              <span className="block text-sm font-normal text-gray-400">{c.state}</span>
            </th>
            <td className="py-3 text-right text-gray-300">{c.over} of {c.days}</td>
            <td className="py-3 text-right text-xl font-bold" style={{ color: pmColor(c.avg) }}>{c.avg.toFixed(1)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export default async function CleanestCitiesPage() {
  const live = await getIndiaRanking().catch(() => []);
  const ready = live.length >= 20;
  const now = live.slice(-10).reverse();
  const newest = live.reduce((m, r) => Math.max(m, Date.parse(r.lastUpdated) || 0), 0);
  const updated = newest ? new Date(newest).toLocaleString('en-IN', { hour: 'numeric', minute: '2-digit', day: 'numeric', month: 'long', timeZone: 'Asia/Kolkata' }) : null;

  const byState = new Map<string, number>();
  top.forEach((c) => byState.set(c.state, (byState.get(c.state) ?? 0) + 1));
  const [bestState, bestCount] = [...byState].sort((a, b) => b[1] - a[1])[0];
  const big = clean.filter((c) => BIG.includes(c.key));
  const met = YEAR_CITIES.filter((c) => c.avg <= 40).length;

  const faqs = [
    { q: 'Which city has the cleanest air in India?', a: `${top[0].name} in ${top[0].state}, among the ${YEAR_CITIES.length} cities with enough official readings in 2026. Its PM2.5 averaged ${top[0].avg.toFixed(1)} µg/m³. ${list(top.slice(1, 5).map((c) => c.name))} come next.` },
    ...(ready ? [{ q: 'Which city has the lowest AQI in India today?', a: `${now[0].name} in ${now[0].state}, with an AQI of ${now[0].aqi} (reading of ${updated} IST).` }] : []),
    { q: 'Which big city in India has the cleanest air?', a: `${big[0].name}, with an average PM2.5 of ${big[0].avg.toFixed(1)} µg/m³ in 2026, followed by ${big[1].name} (${big[1].avg.toFixed(1)}). Delhi averaged ${big.find((c) => c.key === 'delhi')!.avg.toFixed(1)}.` },
    { q: 'Is this the same as the Swachh Survekshan ranking?', a: 'No. Swachh Survekshan scores cleanliness, such as waste collection and toilets. Swachh Vayu Survekshan scores what a city does about air pollution. This page ranks the air that official monitors measured.' },
    { q: 'Why is my hill town or city not here?', a: 'Many clean places, including most hill stations, have no official monitor. Others, such as Shillong and Aizawl, did not have enough readings this year to rank fairly.' },
  ];

  const jsonLd = [
    { '@context': 'https://schema.org', '@type': 'ItemList', name: 'Cleanest cities in India in 2026 by PM2.5', itemListElement: top.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, url: `${siteUrl}/year-in-air-2026/${c.key}` })) },
    { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: siteUrl },
        { '@type': 'ListItem', position: 2, name: 'Cleanest cities in India', item: url },
      ],
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#090d12]">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <Navigation />
      <main className="flex-1 w-full max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-14">
        <header className="space-y-4">
          <h1 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight text-balance">Cleanest cities in India by air quality</h1>
          <p className="text-lg text-gray-300 max-w-2xl">
            <strong className="text-white">{top[0].name}</strong> had the cleanest measured air in 2026, ahead of {top[1].name} and {top[2].name}.
            {bestCount > 2 && ` ${bestCount} of the top 20 are in ${bestState}.`} The ranking covers {YEAR_CITIES.length} cities, from 1 January to {longDate(YEAR_META.end)}.
          </p>
        </header>

        <section aria-labelledby="top" className="space-y-4">
          <h2 id="top" className="text-2xl font-bold text-white">Top 20 for 2026</h2>
          <Table rows={top} caption="Twenty Indian cities with the lowest average PM2.5 in 2026" />
          <p className="text-sm text-gray-400 max-w-2xl">
            Lower is cleaner. India&apos;s yearly limit is 40 µg/m³, and {met} of {YEAR_CITIES.length} cities met it. The WHO guideline is 5, and none did.
            Most small cities have one monitor, so their place depends on where it stands.
          </p>
        </section>

        {ready && (
          <section aria-labelledby="now" className="space-y-4">
            <h2 id="now" className="text-2xl font-bold text-white">Lowest AQI right now</h2>
            <p className="text-gray-400">Official stations, latest at {updated} IST.</p>
            <ol className="grid sm:grid-cols-2 gap-x-10">
              {now.map((r) => (
                <li key={r.key} className="flex items-baseline justify-between border-t border-white/10 py-3">
                  <span>
                    <Link href={`/${r.key}`} prefetch={false} className="font-semibold text-white hover:text-emerald-400">{r.name}</Link>
                    <span className="block text-sm text-gray-400">{r.state}</span>
                  </span>
                  <span className="text-xl font-bold tabular-nums" style={{ color: r.color }}>{r.aqi}</span>
                </li>
              ))}
            </ol>
            <Link href="/most-polluted-cities-in-india" className="inline-block text-emerald-400 underline">See the live ranking of every city</Link>
          </section>
        )}

        <section aria-labelledby="big" className="space-y-4">
          <h2 id="big" className="text-2xl font-bold text-white">Big cities, cleanest first</h2>
          <Table rows={big} caption="Large Indian cities by average PM2.5 in 2026, cleanest first" />
        </section>

        <section aria-labelledby="faq" className="space-y-6 max-w-2xl">
          <h2 id="faq" className="text-2xl font-bold text-white">Questions</h2>
          {faqs.map((f) => (
            <div key={f.q} className="space-y-1">
              <h3 className="font-semibold text-white">{f.q}</h3>
              <p className="text-gray-300 leading-relaxed">{f.a}</p>
            </div>
          ))}
        </section>

        <YearMethod />
      </main>
      <Footer />
    </div>
  );
}
