import type { Metadata } from 'next';
import Link from '@/components/Link';
import { Navigation } from '@/components/Navigation';
import { Footer } from '@/components/Footer';
import { ShopLinks } from '@/components/ShopLinks';
import { PurifierCalculator } from '@/components/PurifierCalculator';
import { getSiteUrl } from '@/lib/site';

const siteUrl = getSiteUrl();
const url = `${siteUrl}/air-purifier-calculator`;
const title = 'Air Purifier Size Calculator (CADR) for Delhi NCR Rooms';
const description =
  'Work out the CADR your room needs from its size and today’s PM2.5. See how much cleaner the air inside gets with the windows closed. Free, no sign-up.';

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: url },
  openGraph: { title, description, url, type: 'website' },
  twitter: { card: 'summary_large_image', title, description },
};

const faqs = [
  {
    q: 'What CADR do I need for my room?',
    a: 'Multiply the room volume by the number of air changes per hour you want. For Delhi winters aim for 5 changes an hour: a 12×14 ft bedroom with a 10 ft ceiling (about 48 m³) needs a PM2.5 CADR of about 240 m³/h (140 CFM).',
  },
  {
    q: 'Is CADR the same as the room size on the box?',
    a: 'No. Room-size claims often assume only 1 or 2 air changes an hour, which is too little for Delhi NCR smog. Compare the smoke or PM2.5 CADR in m³/h or CFM instead.',
  },
  {
    q: 'Do I need a HEPA filter?',
    a: 'Yes. A True HEPA (H13) filter captures at least 99.95% of particles at the most penetrating size. Ionisers and "HEPA-type" filters remove far less PM2.5.',
  },
  {
    q: 'Should I keep windows closed when the purifier runs?',
    a: 'Yes, on Poor or worse days. Each air change from an open window brings outdoor PM2.5 back in. Air the room briefly at the cleanest hour shown on your area’s AQI page.',
  },
];

export default function AirPurifierCalculatorPage() {
  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'WebApplication',
      name: 'Air Purifier Size Calculator',
      url,
      applicationCategory: 'UtilitiesApplication',
      operatingSystem: 'Any',
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'INR' },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: faqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: siteUrl },
        { '@type': 'ListItem', position: 2, name: 'Air purifier calculator', item: url },
      ],
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#090d12]">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <Navigation />
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-8">
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-gray-400">
          <Link href="/" className="hover:text-emerald-400">Home</Link>
          <span>/</span>
          <span className="text-white font-medium">Air purifier calculator</span>
        </nav>

        <header className="space-y-3 max-w-3xl">
          <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">Air purifier size calculator</h1>
          <p className="text-gray-300 leading-relaxed">
            Enter your room size to find the clean air delivery rate (CADR) you need. We fill in today&apos;s Delhi PM2.5
            from live CPCB data, so you can also see how clean your indoor air gets with the windows closed.
          </p>
        </header>

        <PurifierCalculator />

        <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-xl border border-white/10 bg-[#0e141f] p-5 space-y-2">
            <h2 className="text-base font-bold text-white">How the calculation works</h2>
            <p className="text-sm text-gray-300 leading-relaxed">
              Required CADR = room volume × air changes per hour. Five changes an hour matches the common &quot;2/3 rule&quot;
              (CADR in CFM at least two-thirds of the floor area in sq ft, for an 8 ft ceiling).
            </p>
            <p className="text-sm text-gray-300 leading-relaxed">
              The indoor estimate uses a standard single-room balance. With windows closed, outdoor air leaks in about 0.7
              times an hour, about 80% of outdoor particles get through, and some settle on surfaces. Real rooms vary, so use
              it to compare options rather than as an exact reading.
            </p>
          </div>
          <div className="rounded-xl border border-white/10 bg-[#0e141f] p-5 space-y-2">
            <h2 className="text-base font-bold text-white">Getting the most from a purifier</h2>
            <ul className="text-sm text-gray-300 space-y-1.5 list-disc pl-5">
              <li>Run it on a high setting. The CADR on the box is measured at the top speed.</li>
              <li>Keep doors and windows closed on Poor, Very Poor and Severe days.</li>
              <li>Put it where air can flow, not in a corner or behind furniture.</li>
              <li>Replace the HEPA filter as the maker says. A clogged filter moves far less air.</li>
            </ul>
          </div>
        </section>

        <p className="text-sm text-gray-300">
          Know your CADR? Our{' '}
          <Link href="/air-purifiers" className="text-emerald-400 underline">air purifier buying guide</Link> lists four
          models by room size, with rough prices.
        </p>

        <ShopLinks />

        <section className="space-y-3">
          <h2 className="text-lg font-bold text-white">Frequently asked questions</h2>
          {faqs.map((f) => (
            <details key={f.q} className="rounded-xl border border-white/10 bg-[#0e141f] p-4">
              <summary className="cursor-pointer text-sm font-semibold text-white">{f.q}</summary>
              <p className="mt-2 text-sm text-gray-300 leading-relaxed">{f.a}</p>
            </details>
          ))}
        </section>

        <p className="text-xs text-gray-500">
          Source: CPCB (Central Pollution Control Board) real-time data via data.gov.in for the live PM2.5. General guidance,
          not medical advice. <Link href="/disclaimer" className="underline">Disclaimer</Link>
        </p>
      </main>
      <Footer />
    </div>
  );
}
