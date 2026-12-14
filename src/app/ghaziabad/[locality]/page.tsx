import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { DELHI_NCR_STATIONS } from '@/lib/fixtures/delhi-stations';
import { Navigation } from '@/components/Navigation';
import { Footer } from '@/components/Footer';
import { MapPin, ShieldCheck, ArrowLeft, Wind, ExternalLink, HelpCircle } from 'lucide-react';
import { getSiteUrl } from '@/lib/site';
import { LiveAQISection } from '@/components/addons/LiveAQISection';
import { LocalityEstimatePage } from '@/components/LocalityEstimatePage';
import { findLocality, localityMetadata } from '@/lib/localities';
import { shareQuery } from '@/lib/places';

/** Rendered per request from the current 10-minute feed window, never an old saved page. */
export const dynamic = 'force-dynamic';

interface LocalityPageProps {
  params: {
    locality: string;
  };
}

const siteUrl = getSiteUrl();

const label = (n: string) => n.replace(/,?\s*Ghaziabad$/i, '');

const GHAZIABAD_EDITORIAL = new Proxy({} as Record<string, { title: string; description: string; editorial: string; localSources: string; stationId: string }>, {
  get(_t, key: string) {
    const s = DELHI_NCR_STATIONS.find((x) => x.slug === key && x.city === 'Ghaziabad');
    if (!s) return undefined;
    const name = label(s.name);
    return {
      stationId: s.id,
      title: `${name} Ghaziabad AQI Today`,
      description: `${name} Ghaziabad AQI today from the official ${s.agency} monitoring station. Live PM2.5, PM10, cigarette meter and the best time to open windows.`,
      editorial: `${name} is covered by a continuous ${s.agency} air quality monitoring station in Ghaziabad, Uttar Pradesh, close to East Delhi and the NH-9 and NH-24 corridors. Readings here reflect local traffic and construction as well as regional pollution that builds up across Delhi NCR in winter.`,
      localSources: 'Heavy freight and diesel traffic, small industrial units, construction dust, waste burning, and regional smoke drifting in from neighbouring districts.',
    };
  },
});

/** Pages are generated on first request (then cached 5 minutes) so they are always rendered with live data, never with empty build-time data. */
export async function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: LocalityPageProps): Promise<Metadata> {
  const locKey = params.locality.toLowerCase();
  const editorial = GHAZIABAD_EDITORIAL[locKey];
  const station = DELHI_NCR_STATIONS.find((s) => s.slug === locKey && s.city === 'Ghaziabad');

  if (!editorial || !station) {
    const unmon = findLocality('Ghaziabad', locKey);
    return unmon ? localityMetadata(unmon) : {};
  }

  const url = `${siteUrl}/ghaziabad/${locKey}`;

  const shortTitle = `${label(station.name)} Ghaziabad AQI Today – Live PM2.5 & Air Quality`;
  return {
    title: shortTitle,
    description: editorial.description,
    alternates: {
      canonical: url,
    },
    openGraph: {
      title: shortTitle,
      description: editorial.description,
      url,
      type: 'website',
      images: [{ url: `${siteUrl}/api/card?${shareQuery({ kind: 'station', id: station.id })}&format=og`, width: 1200, height: 630 }],
    },
    twitter: {
      card: 'summary_large_image',
      title: shortTitle,
      description: editorial.description,
    },
  };
}

export default function LocalityPage({ params }: LocalityPageProps) {
  const locKey = params.locality.toLowerCase();
  const editorial = GHAZIABAD_EDITORIAL[locKey];
  const station = DELHI_NCR_STATIONS.find((s) => s.slug === locKey && s.city === 'Ghaziabad');

  if (!editorial || !station) {
    const unmon = findLocality('Ghaziabad', locKey);
    if (unmon) return <LocalityEstimatePage locality={unmon} />;
    notFound();
  }

  const otherGhaziabad = DELHI_NCR_STATIONS.filter(
    (s) => s.city === 'Ghaziabad' && s.slug !== locKey
  );

  const faqs = [
    {
      q: `What is ${label(station.name)} AQI today?`,
      a: `${label(station.name)} AQI today is measured continuously by the ${station.agency} CAAQMS station in Ghaziabad. Live PM2.5, PM10, and National AQI (NAQI) levels are updated hourly on AirScope India.`,
    },
    {
      q: `Why is air pollution high in ${label(station.name)}?`,
      a: `Air quality in ${label(station.name)} is predominantly affected by: ${editorial.localSources}`,
    },
    {
      q: `How can residents in Ghaziabad protect their health on high AQI days?`,
      a: `When AQI in Ghaziabad exceeds 200 (Poor band), use certified N95 respirators outdoors, avoid morning workouts outdoors, and use HEPA air filtration indoors.`,
    },
  ];

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: siteUrl },
      { '@type': 'ListItem', position: 2, name: 'Ghaziabad AQI', item: `${siteUrl}/ghaziabad` },
      { '@type': 'ListItem', position: 3, name: `${label(station.name)} AQI`, item: `${siteUrl}/ghaziabad/${locKey}` },
    ],
  };

  const faqJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((faq) => ({
      '@type': 'Question',
      name: faq.q,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.a,
      },
    })),
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#090d12]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />

      <Navigation />

      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-gray-400">
          <Link href="/" className="hover:text-emerald-400">
            Home
          </Link>
          <span>/</span>
          <Link href="/ghaziabad" className="hover:text-emerald-400">
            Ghaziabad
          </Link>
          <span>/</span>
          <span className="text-white font-medium">{station.name}</span>
        </nav>

        <LiveAQISection
          target={{ kind: 'station', id: station.id }}
          pagePath={`/ghaziabad/${params.locality.toLowerCase()}`}
          title={`${label(station.name)} AQI right now`}
          fallback={{ stationId: station.id }}
        />

        {/* Hero Header */}
        <div className="space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-xs font-mono text-emerald-400">
            <span>{station.agency} — Official Continuous CAAQMS</span>
          </div>

          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-white tracking-tight">
            {station.name} Air Quality Index (AQI) Live
          </h1>

          <p className="text-sm sm:text-base text-gray-300 max-w-3xl leading-relaxed">
            {editorial.editorial}
          </p>
        </div>

        {/* Station Meta Card */}
        <div className="p-6 rounded-2xl bg-[#0e141f] border border-white/10 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/5 pb-4">
            <div>
              <span className="text-[11px] font-mono uppercase text-gray-400">Official Station Identifier</span>
              <h3 className="text-lg font-bold text-white">{station.name} — {station.agency}</h3>
            </div>
            <Link
              href={`/?station=${station.id}#live-aqi`}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 font-semibold text-xs border border-emerald-500/30 transition-all self-start sm:self-auto"
            >
              <span>View Live Dashboard Feed</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs font-mono text-gray-300 pt-1">
            <div>
              <span className="text-gray-500 block text-[10px] uppercase">Address</span>
              <span className="font-sans text-gray-200">{station.address}</span>
            </div>
            <div>
              <span className="text-gray-500 block text-[10px] uppercase">Coordinates</span>
              <span>{station.latitude.toFixed(4)}°N, {station.longitude.toFixed(4)}°E</span>
            </div>
            <div>
              <span className="text-gray-500 block text-[10px] uppercase">Standard</span>
              <span>CPCB Indian NAQI</span>
            </div>
          </div>
        </div>

        {/* Pollution Dynamics & Local Sources */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="p-6 rounded-2xl bg-[#0e141f] border border-white/10 space-y-3">
            <h2 className="font-bold text-base text-white flex items-center gap-2">
              <Wind className="w-4 h-4 text-emerald-400" />
              <span>Local Pollution Sources</span>
            </h2>
            <p className="text-xs text-gray-300 leading-relaxed">{editorial.localSources}</p>
          </div>

          <div className="p-6 rounded-2xl bg-[#0e141f] border border-white/10 space-y-3">
            <h2 className="font-bold text-base text-white flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>Health Guidance for {station.name}</span>
            </h2>
            <p className="text-xs text-gray-300 leading-relaxed">
              When ambient particulate levels spike into Poor or Severe bands (NAQI &gt; 200), sensitive
              residents in {station.name} should limit outdoor exertion, wear N95 masks when commuting, and seal
              indoor living spaces with HEPA filtration.
            </p>
          </div>
        </div>

        {/* Visible FAQ Section (Mandatory for valid FAQPage schema) */}
        <section className="space-y-4 pt-4 border-t border-white/10">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <HelpCircle className="w-4 h-4 text-emerald-400" />
            <span>Frequently Asked Questions about {station.name} AQI</span>
          </h2>
          <div className="space-y-4">
            {faqs.map((faq, i) => (
              <div key={i} className="p-5 rounded-xl bg-[#0e141f] border border-white/10 space-y-1.5">
                <h3 className="font-semibold text-sm text-white">{faq.q}</h3>
                <p className="text-xs text-gray-300 leading-relaxed">{faq.a}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Learn More Links */}
        <div className="pt-4 border-t border-white/10 space-y-3">
          <h3 className="text-sm font-bold text-white">Learn About Air Quality</h3>
          <div className="flex flex-wrap gap-2 text-xs">
            <Link href="/learn/what-is-aqi" className="px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-gray-300 hover:text-white transition-colors">
              What is AQI? →
            </Link>
            <Link href="/learn/pm25-vs-pm10" className="px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-gray-300 hover:text-white transition-colors">
              PM2.5 vs PM10 →
            </Link>
            <Link href="/learn/air-pollution-health-effects" className="px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-gray-300 hover:text-white transition-colors">
              Health Effects →
            </Link>
          </div>
        </div>

        {/* Cross Locality Links */}
        <div className="pt-4 border-t border-white/10 space-y-3">
          <h3 className="text-sm font-bold text-white">Compare Nearby Localities in Ghaziabad</h3>
          <div className="flex flex-wrap gap-2 text-xs">
            {otherGhaziabad.map((s) => (
              <Link
                key={s.id}
                href={`/ghaziabad/${s.slug}`}
                className="px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-gray-300 hover:text-white transition-colors"
              >
                {s.name} AQI →
              </Link>
            ))}
            <Link
              href="/ghaziabad"
              className="px-3 py-1.5 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/20 text-emerald-400 font-medium transition-colors"
            >
              All Ghaziabad Stations →
            </Link>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
