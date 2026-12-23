import type { Metadata } from 'next';
import Link from '@/components/Link';
import { Navigation } from '@/components/Navigation';
import { Footer } from '@/components/Footer';
import { EmbedBuilder } from '@/components/EmbedBuilder';
import { embedOptions } from '@/lib/embed';
import { getSiteUrl } from '@/lib/site';

const siteUrl = getSiteUrl();
const title = 'Free AQI Widget for Your Website – Embed Live Air Quality';
const description =
  'Add a live air quality (AQI) widget for Delhi, Mumbai, Kolkata, Bengaluru, Chennai, Lucknow, Patna and more to your website or blog. Free, CPCB data, one line of code.';

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: `${siteUrl}/embed` },
  openGraph: { title, description, url: `${siteUrl}/embed`, type: 'website' },
  twitter: { card: 'summary', title, description },
};

const faqs = [
  { q: 'Is the widget free?', a: 'Yes. It is free for websites, blogs, schools, housing societies and news sites. The only condition is that you keep the “Live AQI data by AirScope India” link that comes with the snippet.' },
  { q: 'Where does the data come from?', a: 'Official CPCB (Central Pollution Control Board) station readings. Areas without a station show an estimate from the nearest stations and are labelled as such.' },
  { q: 'How often does it update?', a: 'The widget refreshes from the latest CPCB feed about every 10 minutes. The card shows the time of the last reading.' },
  { q: 'Can I change the size or colours?', a: 'Pick a dark or light theme and a width from 220 to 600 px in the builder. The height is 150 px.' },
];

export default function EmbedDocsPage() {
  const faqLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
  };
  return (
    <>
      <Navigation />
      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-10 space-y-8">
        <header className="space-y-3">
          <h1 className="text-3xl font-extrabold text-white tracking-tight">Embed a live AQI widget</h1>
          <p className="text-slate-300 leading-relaxed">
            Show today’s air quality on your own site. Choose a city, monitoring station or area, copy the snippet and
            paste it into your page. Data: CPCB.
          </p>
        </header>

        <EmbedBuilder options={embedOptions()} origin={siteUrl} />

        <section className="space-y-3">
          <h2 className="text-xl font-bold text-white">How to add it</h2>
          <ol className="list-decimal pl-5 space-y-1.5 text-sm text-slate-300">
            <li>Pick a location, theme and width above.</li>
            <li>Copy either snippet. The iframe works in any page builder; the script tag is one line.</li>
            <li>Paste it into your page’s HTML (in WordPress use a “Custom HTML” block).</li>
          </ol>
          <p className="text-sm text-slate-400">
            Want more than a widget? See the full <Link className="text-emerald-400 hover:underline" href="/">live Delhi NCR map</Link>.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-bold text-white">Questions</h2>
          {faqs.map((f) => (
            <div key={f.q}>
              <h3 className="font-semibold text-slate-100 text-sm">{f.q}</h3>
              <p className="text-sm text-slate-400 mt-1 leading-relaxed">{f.a}</p>
            </div>
          ))}
        </section>
        <p className="text-xs text-slate-500">Source: CPCB</p>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }} />
      </main>
      <Footer />
    </>
  );
}
