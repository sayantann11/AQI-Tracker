'use client';

import React, { useState } from 'react';
import { Check, Download, Link2, Share2 } from 'lucide-react';

export interface RivalOption {
  key: string;
  name: string;
  line: string;
  cigarettes: number;
}

interface Props {
  cityKey: string;
  cityName: string;
  cigarettes: number;
  shareText: string;
  pageUrl: string;
  rivals: RivalOption[];
  defaultRivalKey: string;
}

/** Rival picker plus the share buttons. The story image always matches the rival on screen. */
export function YearShare({ cityKey, cityName, cigarettes, shareText, pageUrl, rivals, defaultRivalKey }: Props) {
  const [rivalKey, setRivalKey] = useState(defaultRivalKey);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const rival = rivals.find((r) => r.key === rivalKey) ?? rivals[0];
  const image = `/api/year-card?city=${cityKey}&vs=${rival.key}&format=story`;
  const most = Math.max(cigarettes, rival.cigarettes);

  const shareStory = async () => {
    setBusy(true);
    setNote('');
    try {
      const res = await fetch(image);
      if (!res.ok) throw new Error();
      const blob = await res.blob();
      const file = new File([blob], `${cityKey}-year-in-air-2026.png`, { type: 'image/png' });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], text: shareText });
      } else {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = file.name;
        a.click();
        URL.revokeObjectURL(a.href);
        setNote('Image saved. Add it to your story or status.');
      }
    } catch (e) {
      if ((e as Error)?.name !== 'AbortError') setNote('The image could not be made. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(pageUrl);
      setNote('Link copied.');
    } catch {
      setNote(pageUrl);
    }
  };

  const button = 'inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold transition-colors';
  return (
    <div className="space-y-10">
      <section aria-labelledby="share" className="space-y-3">
        <h2 id="share" className="sr-only">Share {cityName}&apos;s year</h2>
        <div className="flex flex-col sm:flex-row flex-wrap gap-3">
          <a
            href={`https://wa.me/?text=${encodeURIComponent(shareText)}`}
            target="_blank"
            rel="noopener noreferrer"
            className={`${button} bg-[#25D366] hover:bg-[#1fbd5a] text-black`}
          >
            <Share2 className="w-4 h-4" /> Send on WhatsApp
          </a>
          <button type="button" onClick={shareStory} disabled={busy} className={`${button} bg-orange-300 hover:bg-orange-200 text-black disabled:opacity-60`}>
            <Download className="w-4 h-4" /> {busy ? 'Making your image…' : 'Share as a story image'}
          </button>
          <button type="button" onClick={copy} className={`${button} bg-white/10 hover:bg-white/15 text-white`}>
            {note === 'Link copied.' ? <Check className="w-4 h-4" /> : <Link2 className="w-4 h-4" />} Copy link
          </button>
        </div>
        <p role="status" className="text-sm text-stone-300 min-h-5">{note}</p>
      </section>

      <section aria-labelledby="rival" className="space-y-5">
        <div className="flex flex-wrap items-center gap-3">
          <h2 id="rival" className="text-2xl font-bold text-white">{cityName} against</h2>
          <select
            aria-label="City to compare with"
            value={rival.key}
            onChange={(e) => setRivalKey(e.target.value)}
            className="rounded-xl bg-stone-800 border border-stone-600 text-white text-lg px-3 py-2 max-w-full"
          >
            {rivals.map((r) => (
              <option key={r.key} value={r.key}>{r.name}</option>
            ))}
          </select>
        </div>
        <p className="text-lg text-orange-100">{rival.line}</p>
        <dl className="space-y-4">
          {[{ name: cityName, n: cigarettes, tone: 'bg-orange-300' }, { name: rival.name, n: rival.cigarettes, tone: 'bg-stone-400' }].map((b) => (
            <div key={b.name}>
              <dt className="flex justify-between text-sm text-stone-300">
                <span>{b.name}</span>
                <span className="tabular-nums">{b.n.toLocaleString('en-IN')} cigarettes</span>
              </dt>
              <dd className="mt-1 h-3 rounded-full bg-white/10 overflow-hidden">
                <span className={`block h-full rounded-full ${b.tone}`} style={{ width: `${Math.max(2, (b.n / most) * 100)}%` }} />
              </dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}
