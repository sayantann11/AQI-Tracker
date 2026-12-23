'use client';

import React, { useEffect, useState } from 'react';
import Link from '@/components/Link';
import { usePathname } from 'next/navigation';
import { getAdvisory, type Advisory, type AdvisoryLevel } from '@/lib/aqi/advisory';

const STYLE: Record<AdvisoryLevel, string> = {
  poor: 'bg-orange-950/95 border-orange-500/40 text-orange-50',
  very_poor: 'bg-red-950/95 border-red-500/40 text-red-50',
  severe: 'bg-rose-950/95 border-rose-400/50 text-rose-50',
  severe_plus: 'bg-[#2a0a14]/95 border-rose-300/60 text-rose-50',
};

const DISMISS_KEY = 'airscope-advisory-dismissed';

/**
 * Site-wide pollution advisory, shown only when the Delhi average is Poor or worse.
 * Fixed to the bottom of the screen so it never pushes page content down (no layout shift).
 * Dismissing hides it for the session until the level changes.
 */
export function AdvisoryBanner() {
  const pathname = usePathname();
  // The advisory is about Delhi's air, so it stays off pages about other cities and off embedded widgets.
  const first = pathname?.split('/')[1] ?? '';
  const hidden = !['', 'delhi', 'noida', 'gurugram', 'ghaziabad', 'faridabad', 'grap', 'most-polluted-areas-today'].includes(first);
  const [state, setState] = useState<{ aqi: number; advisory: Advisory } | null>(null);

  useEffect(() => {
    if (hidden) return;
    let cancelled = false;
    fetch(`/api/snapshot?k=city&id=delhi&t=${Math.floor(Date.now() / 600000)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        const aqi: number | undefined = j?.snapshot?.aqi;
        const advisory = getAdvisory(aqi);
        if (cancelled || !advisory || aqi === undefined) return;
        try {
          if (sessionStorage.getItem(DISMISS_KEY) === advisory.level) return;
        } catch {
          /* storage blocked: just show it */
        }
        setState({ aqi, advisory });
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [hidden]);

  if (!state || hidden) return null;
  const { aqi, advisory: a } = state;

  const dismiss = () => {
    try {
      sessionStorage.setItem(DISMISS_KEY, a.level);
    } catch {
      /* ignore */
    }
    setState(null);
  };

  return (
    <div
      role="region"
      aria-label="Pollution advisory"
      className="fixed inset-x-0 bottom-0 z-50 px-3 pb-3 sm:px-4 sm:pb-4 pointer-events-none"
    >
      <div
        className={`pointer-events-auto mx-auto max-w-4xl rounded-xl border shadow-2xl backdrop-blur px-4 py-3 flex items-start gap-3 ${STYLE[a.level]}`}
      >
        <span aria-hidden="true" className="mt-0.5 text-lg leading-none">⚠</span>
        <div className="flex-1 text-xs sm:text-sm leading-relaxed">
          <p>
            <strong>
              {a.headline} in Delhi: AQI {aqi}.
            </strong>{' '}
            {a.advice}
          </p>
          <p className="mt-1 text-[11px] opacity-80">
            This is in the GRAP Stage {a.grapStage} range.{' '}
            <Link href="/grap" className="underline">
              See the GRAP stage in force
            </Link>{' '}
            ·{' '}
            <Link href="/delhi" className="underline">
              Live Delhi AQI
            </Link>{' '}
            · Source: CPCB
          </p>
        </div>
        <button
          type="button"
          onClick={dismiss}
          aria-label="Dismiss advisory"
          className="shrink-0 rounded-md px-2 py-1 text-base leading-none opacity-80 hover:opacity-100 hover:bg-white/10"
        >
          ×
        </button>
      </div>
    </div>
  );
}
