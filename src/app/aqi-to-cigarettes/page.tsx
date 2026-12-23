import type { Metadata } from 'next';
import Link from '@/components/Link';
import { Navigation } from '@/components/Navigation';
import { Footer } from '@/components/Footer';
import { CigaretteCalculator } from '@/components/CigaretteCalculator';
import { cigarettesPerDay } from '@/lib/aqi/exposure';
import { getAQICategory } from '@/lib/aqi/category';
import { pm25FromAqi, usAqiFromPm25 } from '@/lib/aqi/scales';
import { yearFor } from '@/lib/year-in-air';
import { getSiteUrl } from '@/lib/site';

const siteUrl = getSiteUrl();
const url = `${siteUrl}/aqi-to-cigarettes`;
const title = 'AQI to Cigarettes Calculator: AQI 200, 300, 400 for India';
const description =
  'How many cigarettes is today’s AQI equal to? Works with Indian (CPCB) and US AQI. AQI 200 is about 4 a day and AQI 400 about 11. See the full table and the method.';

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: url },
  openGraph: { title, description, url, type: 'website' },
  twitter: { card: 'summary', title, description },
};

const LEVELS = [50, 100, 150, 200, 250, 300, 350, 400, 450, 500];
const rows = LEVELS.map((aqi) => {
  const pm25 = pm25FromAqi(aqi, 'in');
  return { aqi, pm25, us: usAqiFromPm25(pm25), cigs: cigarettesPerDay(pm25)!, cat: getAQICategory(aqi) };
});
const cigsAt = (aqi: number) => rows.find((r) => r.aqi === aqi)!.cigs;
const COMPARE = ['delhi', 'patna', 'kolkata', 'mumbai', 'bengaluru', 'chennai'];

const faqs = [
  { q: 'AQI 200 is equal to how many cigarettes?', a: `About ${cigsAt(200)} a day on the Indian AQI, if you breathe that air for 24 hours. On the US scale, 200 means more PM2.5, so it is about ${cigarettesPerDay(pm25FromAqi(200, 'us'))} a day.` },
  { q: 'AQI 300 is equal to how many cigarettes?', a: `About ${cigsAt(300)} a day on the Indian AQI, or ${cigarettesPerDay(pm25FromAqi(300, 'us'))} a day on the US AQI.` },
  { q: 'AQI 500 is equal to how many cigarettes?', a: `India’s AQI stops at 500. That is PM2.5 of 500 µg/m³ or more, or at least ${Math.round(cigsAt(500))} cigarettes a day.` },
  { q: 'What AQI equals one cigarette a day?', a: `PM2.5 of 22 µg/m³, which is an Indian AQI of about 37 or a US AQI of about ${usAqiFromPm25(22)}. India calls that air Good.` },
  { q: 'Is breathing polluted air really the same as smoking?', a: 'No. It compares the average risk of early death, not what is in the smoke. Air pollution has no nicotine, and cigarettes carry many chemicals that city air does not. Smokers also face a far higher risk of lung cancer.' },
  { q: 'Why does another app show a different AQI for my city?', a: 'Many apps use the US scale, which gives a higher number for the same air. Pick the scale your app uses in the calculator above.' },
];

export default function AqiToCigarettesPage() {
  const jsonLd = [
    { '@context': 'https://schema.org', '@type': 'WebApplication', name: 'AQI to Cigarettes Calculator', url, applicationCategory: 'HealthApplication', operatingSystem: 'Any', offers: { '@type': 'Offer', price: '0', priceCurrency: 'INR' } },
    { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: siteUrl },
        { '@type': 'ListItem', position: 2, name: 'AQI to cigarettes', item: url },
      ],
    },
  ];
  const cities = COMPARE.map(yearFor).filter((c) => !!c);

  return (
    <div className="min-h-screen flex flex-col bg-[#0c0a09]">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <Navigation />
      <main className="flex-1 w-full max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-14">
        <header className="space-y-4">
          <h1 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight text-balance">How many cigarettes is your AQI?</h1>
          <p className="text-lg text-stone-300 max-w-2xl">
            Type any AQI. A day at 200 on India&apos;s scale is about {cigsAt(200)} cigarettes, 300 is about {cigsAt(300)}, and 400 is about {Math.round(cigsAt(400))}.
          </p>
        </header>

        <CigaretteCalculator />

        <section aria-labelledby="table" className="space-y-4">
          <h2 id="table" className="text-2xl font-bold text-white">Indian AQI in cigarettes a day</h2>
          <table className="w-full text-left">
            <thead className="text-sm text-stone-400">
              <tr>
                <th scope="col" className="py-2 font-normal">India AQI</th>
                <th scope="col" className="py-2 text-right font-normal">PM2.5 (µg/m³)</th>
                <th scope="col" className="py-2 text-right font-normal">US AQI</th>
                <th scope="col" className="py-2 text-right font-normal">Cigarettes</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.aqi} className="border-t border-white/10 tabular-nums">
                  <th scope="row" className="py-3 text-white font-bold">{r.aqi} <span className="block sm:inline text-sm font-normal text-stone-400">{r.cat.label}</span></th>
                  <td className="py-3 text-right text-stone-300">{r.pm25}</td>
                  <td className="py-3 text-right text-stone-300">{r.us}</td>
                  <td className="py-3 text-right text-xl font-bold text-orange-300">{r.cigs}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="text-sm text-stone-400 max-w-2xl">For 24 hours of breathing outdoor air, when PM2.5 is the pollutant that sets the AQI. When PM10 or ozone sets it, the PM2.5 and the cigarette number are lower.</p>
        </section>

        <section aria-labelledby="cities" className="space-y-4">
          <h2 id="cities" className="text-2xl font-bold text-white">A whole year of city air</h2>
          <ul className="grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-6">
            {cities.map((c) => (
              <li key={c.key}>
                <Link href={`/year-in-air-2026/${c.key}`} className="group block">
                  <span className="block text-3xl font-extrabold text-orange-300 tabular-nums">{c.cigarettes.toLocaleString('en-IN')}</span>
                  <span className="block text-white group-hover:underline">cigarettes in {c.name}, 2026</span>
                </Link>
              </li>
            ))}
          </ul>
          <Link href="/year-in-air-2026" className="inline-block text-orange-300 underline">Find your city&apos;s year</Link>
        </section>

        <section aria-labelledby="method" className="space-y-3 max-w-2xl text-stone-300 leading-relaxed">
          <h2 id="method" className="text-2xl font-bold text-white">How it is worked out</h2>
          <p>
            Scientists at <a href="https://berkeleyearth.org/air-pollution-and-cigarette-equivalence/" target="_blank" rel="noopener noreferrer" className="text-orange-300 underline">Berkeley Earth</a> compared
            deaths linked to air pollution with deaths linked to smoking. A day in air with 22 µg/m³ of PM2.5 came out about as harmful as one cigarette.
          </p>
          <p>
            So we turn the AQI back into PM2.5 with CPCB&apos;s official bands, divide by 22, and adjust for the hours. For AQI 300 that is 120 ÷ 22 = {cigsAt(300)}.
            Indoors, behind a purifier or in a good N95 mask, you breathe less than this.
          </p>
        </section>

        <section aria-labelledby="faq" className="space-y-6 max-w-2xl">
          <h2 id="faq" className="text-2xl font-bold text-white">Questions</h2>
          {faqs.map((f) => (
            <div key={f.q} className="space-y-1">
              <h3 className="font-semibold text-white">{f.q}</h3>
              <p className="text-stone-300 leading-relaxed">{f.a}</p>
            </div>
          ))}
        </section>

        <p className="text-sm text-stone-400">
          Live and yearly readings: Source: CPCB, via data.gov.in and OpenAQ. General information, not medical advice.
        </p>
      </main>
      <Footer />
    </div>
  );
}
