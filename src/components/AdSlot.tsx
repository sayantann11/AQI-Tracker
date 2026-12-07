'use client';

import React, { useEffect } from 'react';
import { ADSENSE_CLIENT_ID } from '@/lib/adsense';

/** Ad unit ids are created in AdSense and supplied through env vars, never hard-coded. */
const SLOT_ENV: Record<string, string | undefined> = {
  top: process.env.NEXT_PUBLIC_ADSENSE_SLOT_TOP,
  infeed: process.env.NEXT_PUBLIC_ADSENSE_SLOT_INFEED,
  rectangle: process.env.NEXT_PUBLIC_ADSENSE_SLOT_RECTANGLE,
};

interface AdSlotProps {
  /** Placement name; mapped to a real AdSense slot id via NEXT_PUBLIC_ADSENSE_SLOT_<NAME>. */
  slotId: string;
  format?: 'leaderboard' | 'rectangle' | 'in-feed';
  className?: string;
}

export const AdSlot: React.FC<AdSlotProps> = ({
  slotId,
  format = 'leaderboard',
  className = '',
}) => {
  const adClientId = ADSENSE_CLIENT_ID;
  const realSlot = SLOT_ENV[slotId.startsWith('hero') ? 'top' : slotId.includes('infeed') ? 'infeed' : slotId];
  const adsEnabled = process.env.NEXT_PUBLIC_ENABLE_ADS === 'true' && !!adClientId && !!realSlot && /^\d+$/.test(realSlot);

  useEffect(() => {
    if (!adsEnabled) return;
    try {
      ((window as any).adsbygoogle = (window as any).adsbygoogle || []).push({});
    } catch {
      // ad blocker or script not ready: ignore
    }
  }, [adsEnabled]);

  // Reserved min-height dimensions to prevent Cumulative Layout Shift (CLS)
  const formatDimensions = {
    leaderboard: 'min-h-[90px] max-w-4xl',
    rectangle: 'min-h-[250px] max-w-sm',
    'in-feed': 'min-h-[120px] max-w-2xl',
  };

  // If ads are disabled in env, return null in production, or a clean placeholder in dev
  if (!adsEnabled) {
    if (process.env.NODE_ENV === 'development') {
      return (
        <div
          className={`w-full mx-auto my-6 flex items-center justify-center rounded-xl border border-dashed border-white/10 bg-white/[0.02] p-4 text-center font-mono text-xs text-gray-400 ${formatDimensions[format]} ${className}`}
        >
          <div className="space-y-1">
            <span className="text-[10px] uppercase tracking-wider text-emerald-400 font-bold">
              [Sponsor Placement Reserved: {slotId}]
            </span>
            <p className="text-[11px] text-gray-400">
              Zero CLS reserved slot. Ads disabled by default (NEXT_PUBLIC_ENABLE_ADS=false).
            </p>
          </div>
        </div>
      );
    }
    return null;
  }

  return (
    <div
      className={`w-full mx-auto my-6 flex items-center justify-center rounded-xl bg-[#090d12] overflow-hidden ${formatDimensions[format]} ${className}`}
    >
      <ins
        className="adsbygoogle"
        style={{ display: 'block' }}
        data-ad-client={adClientId}
        data-ad-slot={realSlot}
        data-ad-format="auto"
        data-full-width-responsive="true"
      />
    </div>
  );
};
