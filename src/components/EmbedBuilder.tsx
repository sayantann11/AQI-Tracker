'use client';

import React, { useMemo, useState } from 'react';
import type { EmbedOption } from '@/lib/embed';

const GROUPS: { kind: EmbedOption['kind']; label: string }[] = [
  { kind: 'city', label: 'Cities' },
  { kind: 'station', label: 'Monitoring stations' },
  { kind: 'place', label: 'Areas' },
];

export function EmbedBuilder({ options, origin }: { options: EmbedOption[]; origin: string }) {
  const [value, setValue] = useState('city:delhi');
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [width, setWidth] = useState(320);
  const [copied, setCopied] = useState<string | null>(null);

  const [kind, id] = value.split(':');
  const src = `${origin}/embed/${kind}/${id}#${theme}`;
  const backlink = kind === 'city' ? `${origin}/${id}` : origin;

  const iframeSnippet = useMemo(
    () =>
      `<iframe src="${src}" title="Air quality index" width="${width}" height="150" style="border:0;max-width:100%" loading="lazy"></iframe>\n` +
      `<a href="${backlink}" rel="noopener">Live AQI data by AirScope India</a>`,
    [src, width, backlink]
  );
  const scriptSnippet = useMemo(
    () =>
      `<script async src="${origin}/embed.js" data-airscope data-kind="${kind}" data-id="${id}" data-theme="${theme}" data-width="${width}"></script>`,
    [origin, kind, id, theme, width]
  );

  const copy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(key);
      setTimeout(() => setCopied(null), 1500);
    } catch {
      /* clipboard blocked: user can select the text */
    }
  };

  const field = 'rounded-lg border border-white/15 bg-black/30 px-3 py-2 text-sm text-slate-100';
  const box = 'w-full rounded-lg border border-white/10 bg-black/40 p-3 text-xs text-emerald-200 font-mono whitespace-pre-wrap break-all';

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <label className="text-xs text-slate-400 space-y-1 sm:col-span-3">
          <span>Location</span>
          <select className={`${field} w-full`} value={value} onChange={(e) => setValue(e.target.value)}>
            {GROUPS.map((g) => (
              <optgroup key={g.kind} label={g.label}>
                {options
                  .filter((o) => o.kind === g.kind)
                  .map((o) => (
                    <option key={`${o.kind}:${o.id}`} value={`${o.kind}:${o.id}`}>
                      {o.label}
                    </option>
                  ))}
              </optgroup>
            ))}
          </select>
        </label>
        <label className="text-xs text-slate-400 space-y-1">
          <span>Theme</span>
          <select className={`${field} w-full`} value={theme} onChange={(e) => setTheme(e.target.value as 'dark' | 'light')}>
            <option value="dark">Dark</option>
            <option value="light">Light</option>
          </select>
        </label>
        <label className="text-xs text-slate-400 space-y-1">
          <span>Width (px)</span>
          <input
            className={`${field} w-full`}
            type="number"
            min={220}
            max={600}
            value={width}
            onChange={(e) => setWidth(Math.min(600, Math.max(220, Number(e.target.value) || 320)))}
          />
        </label>
      </div>

      <div>
        <div className="text-xs text-slate-400 mb-2">Preview</div>
        <div className="rounded-xl bg-white/5 p-4">
          <iframe key={src} src={src} title="Widget preview" width={width} height={150} style={{ border: 0, maxWidth: '100%' }} />
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs text-slate-400">
          <span>Option 1: iframe (works everywhere, includes the credit link)</span>
          <button className="text-emerald-400 hover:underline" onClick={() => copy('iframe', iframeSnippet)}>
            {copied === 'iframe' ? 'Copied' : 'Copy'}
          </button>
        </div>
        <pre className={box}>{iframeSnippet}</pre>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs text-slate-400">
          <span>Option 2: script tag (adds the widget and the credit link for you)</span>
          <button className="text-emerald-400 hover:underline" onClick={() => copy('script', scriptSnippet)}>
            {copied === 'script' ? 'Copied' : 'Copy'}
          </button>
        </div>
        <pre className={box}>{scriptSnippet}</pre>
      </div>
    </div>
  );
}
