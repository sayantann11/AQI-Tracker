'use client';

import React, { useEffect, useRef, useState } from 'react';
import { PM25_PER_CIGARETTE } from '@/lib/aqi/exposure';
import { pm25FromAqi, type AqiScale } from '@/lib/aqi/scales';

const MAX: Record<AqiScale, number> = { in: 500, us: 700 };
const fmt = (n: number) => (n >= 10 ? Math.round(n).toLocaleString('en-IN') : (Math.round(n * 10) / 10).toString());

export function CigaretteCalculator() {
  const [aqi, setAqi] = useState('300');
  const [scale, setScale] = useState<AqiScale>('in');
  const [hours, setHours] = useState(24);
  const [delhi, setDelhi] = useState<number | null>(null);
  const touched = useRef(false);

  // Start from Delhi's live AQI, unless the visitor has already typed one
  useEffect(() => {
    let off = false;
    fetch(`/api/snapshot?k=city&id=delhi&t=${Math.floor(Date.now() / 600000)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        const live = j?.snapshot?.aqi;
        if (off || typeof live !== 'number') return;
        setDelhi(live);
        if (!touched.current) setAqi(String(live));
      })
      .catch(() => {});
    return () => {
      off = true;
    };
  }, []);

  const value = Number(aqi);
  const ok = aqi !== '' && Number.isFinite(value) && value >= 0;
  const used = Math.min(value, MAX[scale]);
  const pm25 = ok ? pm25FromAqi(used, scale) : 0;
  const perDay = ((pm25 / PM25_PER_CIGARETTE) * hours) / 24;
  const pick = (v: string) => {
    touched.current = true;
    setAqi(v);
  };

  return (
    <div className="grid md:grid-cols-2 gap-8 md:items-center rounded-3xl bg-stone-900 p-6 sm:p-8">
      <div className="space-y-6">
        <div className="space-y-2">
          <label htmlFor="aqi" className="block text-sm text-stone-300">AQI</label>
          <input
            id="aqi"
            type="number"
            inputMode="numeric"
            min={0}
            max={MAX[scale]}
            value={aqi}
            onChange={(e) => pick(e.target.value)}
            className="w-full rounded-xl bg-black/30 border border-stone-600 focus:border-orange-300 outline-none px-4 py-3 text-4xl font-bold text-white tabular-nums"
          />
          {delhi !== null && Number(aqi) === delhi && scale === 'in' ? (
            <p className="text-sm text-stone-400">Delhi&apos;s average right now</p>
          ) : delhi !== null ? (
            <button type="button" onClick={() => { setScale('in'); pick(String(delhi)); }} className="text-sm text-orange-300 underline">Use Delhi right now ({delhi})</button>
          ) : null}
        </div>
        <fieldset className="space-y-2">
          <legend className="text-sm text-stone-300">Which AQI scale?</legend>
          <div className="flex flex-wrap gap-2">
            {([['in', 'India (CPCB)'], ['us', 'US (most phone apps)']] as [AqiScale, string][]).map(([v, label]) => (
              <label key={v} className="cursor-pointer rounded-xl border border-white/20 px-4 py-2.5 text-stone-200 has-[:checked]:border-orange-300 has-[:checked]:bg-orange-300 has-[:checked]:text-black has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-white">
                <input type="radio" name="scale" checked={scale === v} onChange={() => { touched.current = true; setScale(v); }} className="sr-only" />
                {label}
              </label>
            ))}
          </div>
        </fieldset>
        <label className="block space-y-2">
          <span className="block text-sm text-stone-300">Hours breathing this air: <strong className="text-white">{hours}</strong></span>
          <input type="range" min={1} max={24} value={hours} onChange={(e) => setHours(Number(e.target.value))} className="w-full accent-orange-300" />
        </label>
      </div>
      <div aria-live="polite" className="space-y-2">
        {ok ? (
          <>
            <p className="text-7xl sm:text-8xl font-extrabold text-orange-300 tracking-tight tabular-nums">{fmt(perDay)}</p>
            <p className="text-2xl font-bold text-white">{Math.round(perDay * 10) === 10 ? 'cigarette' : 'cigarettes'} {hours === 24 ? 'a day' : `in ${hours} ${hours === 1 ? 'hour' : 'hours'}`}</p>
            <p className="text-stone-300">
              That is about {fmt(perDay * 30)} a month if every day were like this. It assumes PM2.5 of about {Math.round(pm25)} µg/m³.
              {value > MAX[scale] && ` The scale stops at ${MAX[scale]} here, so the real number may be higher.`}
            </p>
          </>
        ) : (
          <p className="text-xl text-stone-300">Type an AQI to see the number.</p>
        )}
      </div>
    </div>
  );
}
