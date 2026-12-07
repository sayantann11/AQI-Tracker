'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { sizePurifier, suggestedAch, type Unit } from '@/lib/aqi/purifier';

const ROOM_PRESETS: { label: string; l: number; w: number }[] = [
  { label: 'Small bedroom (10×10 ft)', l: 10, w: 10 },
  { label: 'Bedroom (12×14 ft)', l: 12, w: 14 },
  { label: 'Living room (15×20 ft)', l: 15, w: 20 },
  { label: 'Large hall (20×25 ft)', l: 20, w: 25 },
];

const num = (v: string) => {
  const n = parseFloat(v);
  return Number.isFinite(n) ? n : NaN;
};

function Field({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return (
    <label className="block space-y-1">
      <span className="text-xs font-semibold text-gray-300">{label}</span>
      {children}
      {hint && <span className="block text-[11px] text-gray-500">{hint}</span>}
    </label>
  );
}

const inputCls =
  'w-full rounded-lg bg-[#0b1118] border border-white/10 px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500/60';

export function PurifierCalculator() {
  const [unit, setUnit] = useState<Unit>('ft');
  const [length, setLength] = useState('12');
  const [width, setWidth] = useState('14');
  const [height, setHeight] = useState('10');
  const [pm25, setPm25] = useState('150');
  const [ach, setAch] = useState('5');
  const [live, setLive] = useState<{ aqi: number; pm25: number | null; updated: string } | null>(null);

  // Prefill outdoor PM2.5 and the suggested air changes from live Delhi data
  useEffect(() => {
    let cancelled = false;
    fetch(`/api/snapshot?k=city&id=delhi&t=${Math.floor(Date.now() / 600000)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        const s = j?.snapshot;
        if (cancelled || !s) return;
        setLive({ aqi: s.aqi, pm25: s.pm25, updated: s.updated });
        if (s.pm25 != null) setPm25(String(Math.round(s.pm25)));
        setAch(String(suggestedAch(s.aqi)));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const switchUnit = (u: Unit) => {
    if (u === unit) return;
    const f = u === 'm' ? 1 / 3.28084 : 3.28084;
    const conv = (v: string) => (Number.isFinite(num(v)) ? String(Math.round(num(v) * f * 10) / 10) : v);
    setLength(conv(length));
    setWidth(conv(width));
    setHeight(conv(height));
    setUnit(u);
  };

  const r = useMemo(
    () =>
      sizePurifier({
        length: num(length),
        width: num(width),
        height: num(height),
        unit,
        outdoorPm25: Number.isFinite(num(pm25)) ? num(pm25) : 0,
        targetAch: num(ach),
      }),
    [length, width, height, unit, pm25, ach]
  );

  const liveTime = live
    ? new Date(live.updated).toLocaleString('en-IN', { hour: 'numeric', minute: '2-digit', day: 'numeric', month: 'short', timeZone: 'Asia/Kolkata' })
    : null;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
      <form className="lg:col-span-3 rounded-2xl border border-white/10 bg-[#0e141f] p-5 sm:p-6 space-y-5" onSubmit={(e) => e.preventDefault()}>
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-base font-bold text-white">Your room</h2>
          <div className="inline-flex rounded-lg border border-white/10 p-0.5 text-xs" role="group" aria-label="Units">
            {(['ft', 'm'] as Unit[]).map((u) => (
              <button
                key={u}
                type="button"
                onClick={() => switchUnit(u)}
                aria-pressed={unit === u}
                className={`px-3 py-1 rounded-md ${unit === u ? 'bg-emerald-500 text-white' : 'text-gray-300'}`}
              >
                {u === 'ft' ? 'Feet' : 'Metres'}
              </button>
            ))}
          </div>
        </div>

        {unit === 'ft' && (
          <div className="flex flex-wrap gap-2">
            {ROOM_PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => {
                  setLength(String(p.l));
                  setWidth(String(p.w));
                }}
                className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] text-gray-300"
              >
                {p.label}
              </button>
            ))}
          </div>
        )}

        <div className="grid grid-cols-3 gap-3">
          <Field label={`Length (${unit})`}>
            <input className={inputCls} inputMode="decimal" value={length} onChange={(e) => setLength(e.target.value)} />
          </Field>
          <Field label={`Width (${unit})`}>
            <input className={inputCls} inputMode="decimal" value={width} onChange={(e) => setWidth(e.target.value)} />
          </Field>
          <Field label={`Ceiling (${unit})`}>
            <input className={inputCls} inputMode="decimal" value={height} onChange={(e) => setHeight(e.target.value)} />
          </Field>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field
            label="Outdoor PM2.5 (µg/m³)"
            hint={live && live.pm25 != null ? `Filled from live Delhi average (AQI ${live.aqi}, ${liveTime} IST)` : 'Check your area page for the live value'}
          >
            <input className={inputCls} inputMode="decimal" value={pm25} onChange={(e) => setPm25(e.target.value)} />
          </Field>
          <Field label="Air changes per hour" hint="5 is the usual target in Delhi winter. Use 6 for asthma, infants or AQI above 300.">
            <select className={inputCls} value={ach} onChange={(e) => setAch(e.target.value)}>
              {[3, 4, 5, 6, 8].map((v) => (
                <option key={v} value={v}>
                  {v} per hour{v === 5 ? ' (recommended)' : ''}
                </option>
              ))}
            </select>
          </Field>
        </div>
      </form>

      <section aria-live="polite" className="lg:col-span-2 rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-5 sm:p-6 space-y-4">
        <h2 className="text-base font-bold text-white">What you need</h2>
        {r ? (
          <>
            <div>
              <p className="text-[11px] font-mono uppercase tracking-wider text-emerald-400">Minimum CADR</p>
              <p className="text-4xl font-extrabold font-mono text-white">
                {Math.ceil(r.cadrM3h)} <span className="text-base font-sans font-medium text-gray-300">m³/h</span>
              </p>
              <p className="text-sm text-gray-300">≈ {Math.ceil(r.cadrCfm)} CFM for smoke / PM2.5</p>
            </div>
            <ul className="text-sm text-gray-300 space-y-1.5">
              <li>
                Room: {Math.round(r.areaSqFt)} sq ft ({r.areaSqM.toFixed(1)} m²), {r.volumeM3.toFixed(0)} m³
              </li>
              <li>Filters the whole room 5 times in about {Math.round(r.minutesFor5Changes)} minutes</li>
              <li>
                Indoor PM2.5 with windows closed: about <strong className="text-white">{Math.round(r.indoorWithoutPurifier)}</strong> µg/m³
                without a purifier, about <strong className="text-emerald-300">{Math.round(r.indoorPm25)}</strong> µg/m³ with it
              </li>
            </ul>
            <div className="rounded-lg border border-white/10 bg-black/20 p-3 text-xs text-gray-300 space-y-1">
              <p className="font-semibold text-white">When you compare purifiers</p>
              <p>Look for a smoke or PM2.5 CADR at or above this number, a True HEPA (H13) filter, and the CADR on the box rather than a &quot;room size&quot; claim. If one unit falls short, two smaller ones work too.</p>
            </div>
          </>
        ) : (
          <p className="text-sm text-gray-400">Enter the room size to see the result.</p>
        )}
      </section>
    </div>
  );
}
