'use client';

import React, { useState } from 'react';
import { Download, Share2 } from 'lucide-react';

interface Props {
  cardQuery: string;
  shareText: string;
  fileName: string;
}

/** WhatsApp share (text + link, whose preview is the AQI card) and native share / download of the card image. */
export function ShareCardButtons({ cardQuery, shareText, fileName }: Props) {
  const [busy, setBusy] = useState(false);
  const cardUrl = `/api/card?${cardQuery}`;
  const safeName = fileName.toLowerCase().replace(/[^a-z0-9]+/g, '-');

  const shareImage = async () => {
    setBusy(true);
    try {
      const blob = await fetch(cardUrl).then((r) => (r.ok ? r.blob() : Promise.reject()));
      const file = new File([blob], `${safeName}.png`, { type: 'image/png' });
      const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
      if (nav.canShare?.({ files: [file] })) {
        await nav.share({ files: [file], text: shareText });
      } else {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `${safeName}.png`;
        a.click();
        URL.revokeObjectURL(a.href);
      }
    } catch {
      // user cancelled or network error: nothing to do
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-wrap gap-2">
      <a
        href={`https://wa.me/?text=${encodeURIComponent(shareText)}`}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#25D366]/15 hover:bg-[#25D366]/25 border border-[#25D366]/40 text-[#4ade80] text-xs font-semibold transition-colors"
      >
        <Share2 className="w-3.5 h-3.5" />
        Share on WhatsApp
      </a>
      <button
        type="button"
        onClick={shareImage}
        disabled={busy}
        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white text-xs font-semibold transition-colors disabled:opacity-60"
      >
        <Download className="w-3.5 h-3.5" />
        {busy ? 'Making card…' : 'Share AQI card'}
      </button>
    </div>
  );
}
