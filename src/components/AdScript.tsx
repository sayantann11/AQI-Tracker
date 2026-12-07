'use client';

import Script from 'next/script';
import { usePathname } from 'next/navigation';

/** Loads the AdSense library only when ads are switched on, and never inside the /embed widget iframes. */
export function AdScript() {
  const pathname = usePathname();
  const client = process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID;
  if (process.env.NEXT_PUBLIC_ENABLE_ADS !== 'true' || !client || pathname?.startsWith('/embed/')) return null;
  return (
    <Script
      id="adsense-loader"
      async
      strategy="afterInteractive"
      crossOrigin="anonymous"
      src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${client}`}
    />
  );
}
