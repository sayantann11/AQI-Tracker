import type { Metadata } from 'next';
import { AdvisoryBanner } from '@/components/AdvisoryBanner';
import Script from 'next/script';
import './globals.css';
import { getSiteUrl } from '@/lib/site';

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: 'Delhi AQI Today – Live Air Quality Map | AirScope India',
    template: '%s | AirScope India',
  },
  description:
    'Delhi AQI today from 20+ official CPCB/DPCC stations. Live PM2.5 and PM10 for Anand Vihar, Dwarka, Rohini, Noida, Gurugram, Ghaziabad and Faridabad.',
  keywords: [
    'Delhi AQI today',
    'Delhi air quality live',
    'AQI Delhi',
    'Delhi pollution today',
    'Delhi PM2.5',
    'Anand Vihar AQI',
    'Dwarka AQI',
    'Rohini AQI',
    'Noida AQI live',
    'Gurugram AQI',
    'Faridabad AQI',
    'Ghaziabad AQI',
    'Delhi NCR air quality',
    'AirScope India',
    'CPCB air quality index',
    'NAQI India',
  ],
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
    images: [{ url: '/api/card?k=city&id=delhi&format=og', width: 1200, height: 630, alt: 'Delhi AQI today' }],
    title: 'Delhi AQI Today – Live Air Quality Map | AirScope India',
    description:
      'Check Delhi AQI today with live readings from 20+ official CPCB/DPCC monitoring stations. Real-time PM2.5, PM10 for entire Delhi NCR.',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Delhi AQI Today – Live Air Quality Map | AirScope India',
    description:
      'Check Delhi AQI today with live readings from 20+ official CPCB/DPCC monitoring stations.',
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
      'Real-time air quality intelligence platform for Delhi NCR based on official CPCB continuous ambient air quality monitoring station (CAAQMS) data.',
    inLanguage: 'en-IN',
  };

  const organizationJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'AirScope India',
    url: siteUrl,
    logo: `${siteUrl}/icon.svg`,
    description:
      'AirScope India provides hyperlocal real-time air quality data for Delhi NCR powered by official CPCB and DPCC monitoring stations.',
    areaServed: {
      '@type': 'AdministrativeArea',
      name: 'Delhi National Capital Region (NCR), India',
    },
  };

  return (
    <html lang="en" className="dark">
      <head>
        <link rel="preconnect" href="https://basemaps.cartocdn.com" />
        <link rel="dns-prefetch" href="https://photon.komoot.io" />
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
        {process.env.NEXT_PUBLIC_ENABLE_ADS === 'true' && process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID && (
          <Script
            id="adsense-loader"
            async
            strategy="afterInteractive"
            crossOrigin="anonymous"
            src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID}`}
          />
        )}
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
