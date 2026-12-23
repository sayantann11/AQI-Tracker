import type { Metadata } from 'next';
import Link from '@/components/Link';
import { ExternalLink } from 'lucide-react';
import { Navigation } from '@/components/Navigation';
import { Footer } from '@/components/Footer';
import { SupportAirScope } from '@/components/SupportAirScope';
import { getSiteUrl } from '@/lib/site';
import { AQI_CATEGORIES } from '@/lib/aqi/category';
import { AMAZON_DISCLOSURE, amazonSearchUrl } from '@/config/monetization';
import {
  EXTRA_PICKS,
  GUIDE_ACH,
  GUIDE_CEILING_FT,
  GUIDE_REVIEWED,
  MASK_PICKS,
  PURIFIER_PICKS,
  RUN_ADVICE,
  roomSizeLabel,
} from '@/lib/purifier-guide';

const siteUrl = getSiteUrl();
const url = `${siteUrl}/air-purifiers`;
const title = 'Best Air Purifiers for Delhi (2026): What to Buy by Room Size';
const description =
  'Which air purifier to buy for a Delhi NCR room: CADR and HEPA explained, four picks by room size with rough prices, when to run it at each AQI level, and which N95 masks to wear.';

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: url },
  openGraph: { title, description, url, type: 'article' },
  twitter: { card: 'summary_large_image', title, description },
};

const reviewedLabel = new Date(`${GUIDE_REVIEWED}T00:00:00+05:30`).toLocaleDateString('en-IN', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'Asia/Kolkata',
});

const faqs = [
  {
    q: 'What size air purifier do I need for a Delhi bedroom?',
    a: `Aim for ${GUIDE_ACH} air changes an hour. A 12×14 ft bedroom with a ${GUIDE_CEILING_FT} ft ceiling holds about 48 m³ of air, so it needs a PM2.5 CADR of about 240 m³/h.`,
  },
  {
    q: 'Is a HEPA filter enough for Delhi smog?',
    a: 'For PM2.5 and PM10, yes. A True HEPA (H13) filter traps at least 99.95% of fine particles. Gases like NO₂ and smells need an activated carbon layer as well.',
  },
  {
    q: 'Should I buy an ioniser or "HEPA-type" purifier?',
    a: 'No. Ionisers and HEPA-type filters remove far less PM2.5 than True HEPA, and ionisers can give off ozone.',
  },
  {
    q: 'Do cloth or surgical masks work against PM2.5?',
    a: 'Very little. Fine particles pass through cloth and leak around loose surgical masks. Use an N95 or FFP2 that seals around your nose and chin.',
  },
  {
    q: 'How often should I change the filter?',
    a: 'Follow the maker’s filter light, but expect about once a year in Delhi NCR. Wash or vacuum the pre-filter every two weeks in winter.',
  },
];

function ShopButton({ query, label = 'See price on Amazon' }: { query: string; label?: string }) {
  return (
    <a
      href={amazonSearchUrl(query)}
      target="_blank"
      rel="sponsored nofollow noopener"
      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/5 hover:bg-emerald-500/20 border border-white/10 hover:border-emerald-500/40 text-xs text-white font-medium transition-all"
    >
      <span>{label}</span>
      <ExternalLink className="w-3.5 h-3.5 text-gray-400" aria-hidden="true" />
    </a>
  );
}

export default function AirPurifiersPage() {
  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: title,
      description,
      url,
      dateModified: GUIDE_REVIEWED,
      publisher: { '@type': 'Organization', name: 'AirScope India', url: siteUrl },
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
        { '@type': 'ListItem', position: 2, name: 'Air purifier guide', item: url },
      ],
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#090d12]">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <Navigation />
      <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-10">
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-gray-400">
          <Link href="/" className="hover:text-emerald-400">Home</Link>
          <span>/</span>
          <span className="text-white font-medium">Air purifier guide</span>
        </nav>

        <header className="space-y-3 max-w-3xl">
          <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
            Best air purifiers for Delhi: what to buy for your room
          </h1>
          <p className="text-gray-300 leading-relaxed">
            In a Delhi winter much of the outdoor smog finds its way inside, even with the windows shut. A purifier
            only helps if it is big enough for the room, so this guide starts with size, then gives four picks, when to
            run them, and which masks are worth wearing outdoors.
          </p>
          <p className="text-xs text-gray-400">
            Picks and prices checked {reviewedLabel}. {AMAZON_DISCLOSURE} It costs you nothing extra and does not change
            what we recommend.
          </p>
        </header>

        {/* Quick picks */}
        <section aria-labelledby="picks" className="space-y-4">
          <h2 id="picks" className="text-xl font-bold text-white">Four picks by room size</h2>
          <p className="text-sm text-gray-300 leading-relaxed">
            Room sizes assume a {GUIDE_CEILING_FT} ft ceiling and {GUIDE_ACH} air changes an hour, which is what you want
            on Poor to Severe days. Prices are rough figures from Indian retailers this season and change often.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {PURIFIER_PICKS.map((p) => (
              <article key={p.id} className="p-5 rounded-2xl bg-[#0e141f] border border-white/10 space-y-3 flex flex-col">
                <div>
                  <h3 className="font-bold text-white">{p.name}</h3>
                  <p className="text-xs text-emerald-300 font-semibold">
                    Rooms {roomSizeLabel(p.cadrM3h)} · {p.price}
                  </p>
                </div>
                <ul className="text-xs text-gray-300 space-y-1">
                  <li>CADR: {p.cadrM3h} m³/h</li>
                  <li>Filter: {p.filter}</li>
                  <li>Good for: {p.bestFor}</li>
                  <li className="text-gray-400">Keep in mind: {p.watchOut}</li>
                </ul>
                <div className="mt-auto pt-1">
                  <ShopButton query={p.query} />
                </div>
              </article>
            ))}
          </div>
          <p className="text-xs text-gray-400">
            Bigger room? Use two purifiers, one at each end, or look for a CADR of 500 m³/h or more. The{' '}
            <Link href="/air-purifier-calculator" className="text-emerald-400 underline">purifier calculator</Link> works
            out the exact figure for your room.
          </p>
        </section>

        {/* CADR and HEPA */}
        <section aria-labelledby="basics" className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-xl border border-white/10 bg-[#0e141f] p-5 space-y-2">
            <h2 id="basics" className="text-base font-bold text-white">CADR: the number that matters most</h2>
            <p className="text-sm text-gray-300 leading-relaxed">
              CADR (clean air delivery rate) is how much filtered air the purifier pushes out each hour, in m³/h or CFM.
              Multiply your room’s volume by {GUIDE_ACH} to get the CADR you need. A 12×14 ft bedroom needs about 240
              m³/h.
            </p>
            <p className="text-sm text-gray-300 leading-relaxed">
              Ignore the room size printed on the box. It often assumes one or two air changes an hour, which is far too
              few for Delhi in November.
            </p>
          </div>
          <div className="rounded-xl border border-white/10 bg-[#0e141f] p-5 space-y-2">
            <h2 className="text-base font-bold text-white">HEPA, carbon and what to avoid</h2>
            <ul className="text-sm text-gray-300 space-y-1.5 list-disc pl-5">
              <li>True HEPA (H13) catches at least 99.95% of fine particles. That is what removes PM2.5.</li>
              <li>An activated carbon layer helps with smells, smoke and some gases. It does nothing extra for PM2.5.</li>
              <li>Skip ionisers, UV-only and &quot;HEPA-type&quot; filters. They remove much less, and ionisers can make ozone.</li>
              <li>Noise matters at night. Check the decibels at the speed you will actually sleep with.</li>
            </ul>
          </div>
        </section>

        {/* When to run it */}
        <section aria-labelledby="when" className="space-y-4">
          <h2 id="when" className="text-xl font-bold text-white">When to run it, by AQI</h2>
          <p className="text-sm text-gray-300">
            Check your area’s live AQI on the <Link href="/" className="text-emerald-400 underline">AirScope home page</Link>{' '}
            and match it to the row below.
          </p>
          <div className="overflow-x-auto rounded-2xl border border-white/10">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-white/5 text-gray-300">
                <tr>
                  <th className="px-4 py-3 font-semibold">AQI</th>
                  <th className="px-4 py-3 font-semibold">Purifier</th>
                  <th className="px-4 py-3 font-semibold">Mask outdoors</th>
                </tr>
              </thead>
              <tbody>
                {RUN_ADVICE.map((r) => {
                  const cat = AQI_CATEGORIES[r.categoryId];
                  return (
                    <tr key={r.categoryId} className="border-t border-white/10 text-gray-200 align-top">
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className="font-bold" style={{ color: cat.textColor }}>{cat.label}</span>
                        <span className="block text-[11px] text-gray-400">{r.range}</span>
                      </td>
                      <td className="px-4 py-3">{r.purifier}</td>
                      <td className="px-4 py-3">{r.mask}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-gray-400">
            When GRAP restrictions are in force the air is at least Poor. See the{' '}
            <Link href="/grap" className="text-emerald-400 underline">GRAP stage today</Link>.
          </p>
        </section>

        {/* Masks */}
        <section aria-labelledby="masks" className="space-y-4">
          <h2 id="masks" className="text-xl font-bold text-white">N95 masks for going out</h2>
          <p className="text-sm text-gray-300 leading-relaxed">
            A mask only works if air goes through it, not around it. Pinch the nose clip, make sure it covers your chin,
            and check for air leaking past your cheeks when you breathe out. Replace it when it gets damp, dirty or hard
            to breathe through. N95s are not made for small children; keep them indoors on the worst days instead.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {MASK_PICKS.map((m) => (
              <div key={m.query} className="p-5 rounded-2xl bg-[#0e141f] border border-white/10 space-y-3">
                <h3 className="font-bold text-white text-sm">{m.label}</h3>
                <p className="text-xs text-gray-300 leading-relaxed">{m.note}</p>
                <ShopButton query={m.query} />
              </div>
            ))}
          </div>
        </section>

        {/* Running costs */}
        <section aria-labelledby="extras" className="space-y-4">
          <h2 id="extras" className="text-xl font-bold text-white">Filters and running costs</h2>
          <p className="text-sm text-gray-300 leading-relaxed">
            Most home purifiers draw well under 100 watts, so even running one all day adds only a few hundred rupees a
            month to the electricity bill. The bigger yearly cost is the filter, so check its price before you choose a
            model.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {EXTRA_PICKS.map((m) => (
              <div key={m.query} className="p-5 rounded-2xl bg-[#0e141f] border border-white/10 space-y-3">
                <h3 className="font-bold text-white text-sm">{m.label}</h3>
                <p className="text-xs text-gray-300 leading-relaxed">{m.note}</p>
                <ShopButton query={m.query} label="Browse on Amazon" />
              </div>
            ))}
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-bold text-white">Frequently asked questions</h2>
          {faqs.map((f) => (
            <details key={f.q} className="rounded-xl border border-white/10 bg-[#0e141f] p-4">
              <summary className="cursor-pointer text-sm font-semibold text-white">{f.q}</summary>
              <p className="mt-2 text-sm text-gray-300 leading-relaxed">{f.a}</p>
            </details>
          ))}
        </section>

        <div className="p-4 rounded-xl bg-white/5 border border-white/10 text-[11px] text-gray-400 leading-relaxed">
          <strong className="text-white">Affiliate disclosure:</strong> {AMAZON_DISCLOSURE} The shop buttons on this page
          are Amazon India links. If you buy through them, AirScope may earn a small commission at no extra cost to you.
          Picks are chosen on CADR, filter type and price, and no brand has paid to be listed. General guidance, not medical
          advice. <Link href="/disclaimer" className="underline">Disclaimer</Link>
        </div>

        <SupportAirScope />
      </main>
      <Footer />
    </div>
  );
}
