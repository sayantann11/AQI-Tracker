import type { Metadata } from 'next';
import Link from 'next/link';
import { Navigation } from '@/components/Navigation';
import { Footer } from '@/components/Footer';
import { YearCityPicker } from '@/components/YearCityPicker';
import { YearMethod } from '@/components/YearMethod';
import { getSiteUrl } from '@/lib/site';
import { YEAR_CITIES, type YearCity } from '@/lib/year-in-air';

const url = `${getSiteUrl()}/year-in-air-2026`;
const title = 'Year in Air 2026: How Many Cigarettes Did Your City Breathe?';
const description = `Pick your city and see its whole year of air pollution in cigarettes, its worst day, and how it compares with Delhi, Mumbai and ${YEAR_CITIES.length - 2} more Indian cities.`;
const image = { url: `${getSiteUrl()}/api/year-card?format=og`, width: 1200, height: 630, alt: title };

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: url },
  openGraph: { title, description, url, type: 'website', images: [image] },
  twitter: { card: 'summary_large_image', title, description, images: [image.url] },
};

const POPULAR = ['delhi', 'mumbai', 'bengaluru', 'kolkata', 'chennai', 'hyderabad', 'pune', 'ahmedabad', 'jaipur', 'lucknow', 'patna', 'noida'];

function CityTable({ rows, caption }: { rows: YearCity[]; caption: string }) {
  return (
    <table className="w-full text-left">
      <caption className="text-left text-2xl font-bold text-white pb-4">{caption}</caption>
      <thead className="text-sm text-stone-400">
        <tr>
          <th scope="col" className="font-normal py-2">City</th>
          <th scope="col" className="font-normal py-2 text-right">PM2.5</th>
          <th scope="col" className="font-normal py-2 text-right">Cigarettes</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((c) => (
          <tr key={c.key} className="border-t border-white/10">
            <th scope="row" className="py-2.5 font-semibold">
              <Link href={`/year-in-air-2026/${c.key}`} prefetch={false} className="text-white hover:text-orange-300">{c.name}</Link>
            </th>
            <td className="py-2.5 text-right tabular-nums text-stone-300">{Math.round(c.avg)}</td>
            <td className="py-2.5 text-right tabular-nums text-orange-200">{c.cigarettes.toLocaleString('en-IN')}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export default function YearInAirPage() {
  const over = YEAR_CITIES.filter((c) => c.avg > 40).length;
  return (
    <div className="min-h-screen flex flex-col bg-[#0c0a09]">
      <Navigation />
      <main className="flex-1 w-full max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-14">
        <header className="space-y-4">
          <h1 className="text-4xl sm:text-6xl font-extrabold text-white tracking-tight text-balance">
            How many cigarettes did your city <span className="text-orange-300">breathe</span> in 2026?
          </h1>
          <p className="text-lg text-stone-300 max-w-2xl">
            Pick your city to see its whole year of air: the total in cigarettes, the worst day, and how it did against a rival city.
            Then send it to someone who lives there.
          </p>
        </header>

        <YearCityPicker
          cities={YEAR_CITIES.map(({ key, name, state, cigarettes }) => ({ key, name, state, cigarettes }))}
          popular={POPULAR}
        />

        <p className="text-xl text-stone-200 max-w-2xl">
          <strong className="text-white">{over} of {YEAR_CITIES.length} cities</strong> averaged more than India&apos;s yearly PM2.5 limit of 40 µg/m³.
          None met the World Health Organization&apos;s guideline of 5.
        </p>

        <div className="grid md:grid-cols-2 gap-12">
          <CityTable rows={YEAR_CITIES.slice(0, 15)} caption="Most polluted" />
          <CityTable rows={YEAR_CITIES.slice(-15).reverse()} caption="Cleanest" />
        </div>

        <details className="group">
          <summary className="cursor-pointer text-lg text-orange-300 hover:underline">See all {YEAR_CITIES.length} cities</summary>
          <div className="pt-6">
            <CityTable rows={YEAR_CITIES} caption="All cities, most polluted first" />
          </div>
        </details>

        <p>
          <Link href="/most-polluted-cities-in-india" className="text-lg text-orange-300 hover:underline">See today&apos;s live city ranking →</Link>
        </p>
        <YearMethod />
      </main>
      <Footer />
    </div>
  );
}
