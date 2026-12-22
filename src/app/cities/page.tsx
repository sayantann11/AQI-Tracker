import type { Metadata } from 'next';
import Link from 'next/link';
import { Navigation } from '@/components/Navigation';
import { Footer } from '@/components/Footer';
import { getSiteUrl } from '@/lib/site';
import { indiaByState, siteIndex, type PageLink } from '@/lib/site-index';

const siteUrl = getSiteUrl();
const title = 'AQI by City and Area in India – All Live Pages';
const description =
  'Find live AQI for your city: every Indian city with an official CPCB station, from Delhi, Mumbai, Pune, Hyderabad, Jaipur and Ahmedabad to Leh and Thiruvananthapuram.';

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: `${siteUrl}/cities` },
  openGraph: { title, description, url: `${siteUrl}/cities`, type: 'website' },
};

function Links({ heading, links }: { heading: string; links: PageLink[] }) {
  if (links.length === 0) return null;
  return (
    <div className="space-y-2">
      <h3 className="text-xs font-semibold text-gray-400">{heading}</h3>
      <ul className="flex flex-wrap gap-2 text-xs">
        {links.map((l) => (
          <li key={l.href}>
            <Link
              href={l.href}
              prefetch={false}
              className="inline-block px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-gray-200"
            >
              {l.name}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function CitiesPage() {
  const cities = siteIndex();
  const states = indiaByState();
  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: siteUrl },
      { '@type': 'ListItem', position: 2, name: 'All cities', item: `${siteUrl}/cities` },
    ],
  };
  return (
    <div className="min-h-screen flex flex-col bg-[#090d12]">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }} />
      <Navigation />
      <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-10">
        <header className="space-y-3">
          <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">AQI by city and area</h1>
          <p className="text-sm text-gray-300 leading-relaxed max-w-3xl">
            Pick your city or area to see its AQI right now. Places with an official monitor show that station&apos;s own reading.
            Other areas show an estimate from the nearest official stations, and say so on the page.
          </p>
          <p className="text-sm">
            <Link href="/most-polluted-cities-in-india" className="text-emerald-400 hover:underline">See all cities ranked by AQI right now →</Link>
          </p>
          <nav aria-label="Jump to a city" className="flex flex-wrap gap-x-4 gap-y-2 text-sm">
            {cities.map((c) => (
              <a key={c.href} href={`#${c.href.slice(1)}`} className="text-emerald-400 hover:underline">
                {c.name}
              </a>
            ))}
            <a href="#all-india" className="text-emerald-400 hover:underline">More cities by state</a>
          </nav>
        </header>
        {cities.map((c) => (
          <section key={c.href} id={c.href.slice(1)} className="space-y-4 border-t border-white/10 pt-6 scroll-mt-20">
            <h2 className="text-xl font-bold text-white">
              <Link href={c.href} className="hover:text-emerald-400">
                {c.name} AQI
              </Link>{' '}
              <span className="text-sm font-normal text-gray-400">{c.state === c.name ? '' : c.state}</span>
            </h2>
            <Links heading="Official station readings" links={c.stations} />
            <Links heading="Area estimates" links={c.areas} />
          </section>
        ))}
        <section id="all-india" className="space-y-6 border-t border-white/10 pt-6 scroll-mt-20">
          <h2 className="text-xl font-bold text-white">More cities by state</h2>
          {states.map((g) => (
            <Links key={g.state} heading={g.state} links={g.cities} />
          ))}
        </section>
        <p className="text-xs text-gray-500">Source: CPCB (Central Pollution Control Board) real-time data via data.gov.in.</p>
      </main>
      <Footer />
    </div>
  );
}
