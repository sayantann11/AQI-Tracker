'use client';

import { usePathname } from 'next/navigation';
import { ADSENSE_CLIENT_ID } from '@/lib/adsense';

/**
 * AdSense library tag, rendered in <head> so Google can verify the site. Skipped inside the /embed
 * widget iframes. Whether ads actually show is still decided by AdSlot (needs NEXT_PUBLIC_ENABLE_ADS).
 */
export function AdScript() {
  const pathname = usePathname();
  if (pathname?.startsWith('/embed/')) return null;
  return (
    <script
      async
      src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT_ID}`}
      crossOrigin="anonymous"
    />
  );
}
