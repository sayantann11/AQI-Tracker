'use client';

import React, { useState } from 'react';
import type { GrapStage } from '@/config/grap';
import { vehicleVerdict, type Bs, type Fuel, type Kind, type Place, type Registered } from '@/lib/grap/winter-rules';

const TONE = {
  yes: { word: 'Yes, allowed', cls: 'bg-emerald-300 text-black' },
  no: { word: 'No, not allowed', cls: 'bg-rose-400 text-black' },
  depends: { word: 'Depends on its age', cls: 'bg-amber-300 text-black' },
};

function Choice<T extends string>({ legend, value, options, onChange }: { legend: string; value: T; options: [T, string][]; onChange: (v: T) => void }) {
  return (
    <fieldset className="space-y-2">
      <legend className="text-sm text-gray-300">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map(([v, label]) => (
          <label
            key={v}
            className="cursor-pointer rounded-xl border border-white/20 px-4 py-2.5 text-base text-gray-200 has-[:checked]:border-white has-[:checked]:bg-white has-[:checked]:text-black has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-emerald-400"
          >
            <input type="radio" name={legend} value={v} checked={v === value} onChange={() => onChange(v)} className="sr-only" />
            {label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** Answers "is my car allowed?" from the same rules as the tables on the page. */
export function VehicleChecker({ stage, today }: { stage: GrapStage | null; today: string }) {
  const [registered, setRegistered] = useState<Registered>('outside');
  const [place, setPlace] = useState<Place>('delhi');
  const [kind, setKind] = useState<Kind>('car');
  const [fuel, setFuel] = useState<Fuel>('petrol');
  const [bs, setBs] = useState<Bs>('BS4');
  const v = vehicleVerdict({ registered, place, kind, fuel, bs }, stage, today);
  const needsBs = fuel === 'petrol' || fuel === 'diesel';

  return (
    <div className="grid md:grid-cols-[1fr_minmax(0,22rem)] gap-8 md:items-start">
      <div className="space-y-5">
        <Choice legend="Registered in" value={registered} onChange={setRegistered} options={[['outside', 'Outside Delhi (UP, HR…)'], ['delhi', 'Delhi (DL)']]} />
        <Choice legend="Driving in" value={place} onChange={setPlace} options={[['delhi', 'Delhi'], ['ncr', 'Noida, Gurugram, Ghaziabad, Faridabad or Sonipat']]} />
        <Choice legend="Vehicle" value={kind} onChange={setKind} options={[['car', 'Car'], ['bike', 'Bike or scooter']]} />
        <Choice legend="Fuel" value={fuel} onChange={setFuel} options={[['petrol', 'Petrol'], ['diesel', 'Diesel'], ['cng', 'CNG'], ['electric', 'Electric']]} />
        {needsBs && <Choice legend="Emission standard" value={bs} onChange={setBs} options={[['BS6', 'BS6'], ['BS4', 'BS4'], ['BS3', 'BS3 or older']]} />}
      </div>
      <div aria-live="polite" className={`rounded-2xl p-6 space-y-2 md:sticky md:top-24 ${TONE[v.answer].cls}`}>
        <p className="text-3xl font-extrabold tracking-tight">{TONE[v.answer].word}</p>
        <p className="leading-relaxed">{v.reason}</p>
        <p className="text-sm">You also need a valid PUC certificate. Without one, Delhi pumps may not sell you fuel.</p>
      </div>
    </div>
  );
}
