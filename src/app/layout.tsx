import type { Metadata } from 'next';
import { AdvisoryBanner } from '@/components/AdvisoryBanner';
import Script from 'next/script';
import { AdScript } from '@/components/AdScript';
import './globals.css';
import { getSiteUrl } from '@/lib/site';

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: 'AQI Today: Live Air Quality Across India | AirScope',
    template: '%s | AirScope India',
  },
  description:
    'Live AQI for every Indian city with an official CPCB station: Delhi, Mumbai, Bengaluru, Pune, Hyderabad, Kolkata and 280 more. PM2.5, PM10 and city rankings, updated hourly.',
  keywords: ['AQI today', 'India AQI', 'air quality index India', 'live AQI', 'Delhi AQI today', 'Mumbai AQI', 'most polluted city in India', 'PM2.5', 'CPCB AQI'],
  authors: [{ name: 'AirScope India' }],
  creator: 'AirScope India',
  publisher: 'AirScope India',
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    url: siteUrl,
    siteName: 'AirScope India',
    images: [{ url: '/api/ranking-card', width: 1200, height: 630, alt: 'Most polluted cities in India right now' }],
    title: 'AQI Today: Live Air Quality Across India | AirScope',
    description:
      'Live AQI for every Indian city with an official CPCB station, and which ones have the worst and cleanest air right now.',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'AQI Today: Live Air Quality Across India | AirScope',
    description:
      'Live AQI for every Indian city with an official CPCB station, and which ones have the worst and cleanest air right now.',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  alternates: {
    canonical: '/',
  },
  icons: { icon: '/icon.svg', apple: '/icon.svg' },
  verification: process.env.NEXT_PUBLIC_GSC_VERIFICATION
    ? { google: process.env.NEXT_PUBLIC_GSC_VERIFICATION }
    : undefined,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const websiteJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'AirScope India',
    url: siteUrl,
    description:
      'Live air quality for cities across India from official CPCB monitoring stations.',
    inLanguage: 'en-IN',
  };

  const organizationJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'AirScope India',
    url: siteUrl,
    logo: `${siteUrl}/icon.svg`,
    description:
      'AirScope India shows live air quality for cities across India from official CPCB and state pollution board stations.',
    areaServed: { '@type': 'Country', name: 'India' },
  };

  return (
    <html lang="en" className="dark">
      <head>
        <link rel="preconnect" href="https://basemaps.cartocdn.com" />
        <link rel="dns-prefetch" href="https://photon.komoot.io" />
        <link rel="alternate" type="application/atom+xml" title="AirScope India: new and updated pages" href="/feed.xml" />
        <AdScript />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteJsonLd) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd) }}
        />
      </head>
      <body className="min-h-screen bg-[#090d12] text-slate-100 antialiased selection:bg-emerald-500/30 selection:text-emerald-300">
        {children}
        <AdvisoryBanner />
        {process.env.NEXT_PUBLIC_GA_ID && (
          <>
            <Script
              id="ga-loader"
              strategy="afterInteractive"
              src={`https://www.googletagmanager.com/gtag/js?id=${process.env.NEXT_PUBLIC_GA_ID}`}
            />
            <Script id="ga-init" strategy="afterInteractive">{`
              window.dataLayer = window.dataLayer || [];
              function gtag(){dataLayer.push(arguments);}
              gtag('js', new Date());
              gtag('config', '${process.env.NEXT_PUBLIC_GA_ID}', { anonymize_ip: true });
            `}</Script>
          </>
        )}
        {process.env.NEXT_PUBLIC_CLARITY_ID && (
          <Script id="clarity-init" strategy="afterInteractive">{`
            (function(c,l,a,r,i,t,y){
              c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
              t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
              y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
            })(window, document, "clarity", "script", "${process.env.NEXT_PUBLIC_CLARITY_ID}");
          `}</Script>
        )}
      </body>
    </html>
  );
}
