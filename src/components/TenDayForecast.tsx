import React, { Suspense } from 'react';
import Link from '@/components/Link';
import type { TenDay } from '@/lib/server/ten-day';
import { outlookSentences, tomorrowSentences } from '@/lib/ten-day-text';
import { TenDayChart } from './TenDayChart';

const BOX = 'rounded-xl border border-white/10 bg-[#0e141f] p-5 sm:p-6';

export const FORECAST_CAPTION = 'Expected average AQI for each day. The bar shows the likely range: when we tested the forecast, 8 of 10 days ended inside it.';

/** Who the forecast comes from. Shown wherever its numbers are. */
export function ForecastSource() {
  return (
    <>
      Our own forecast, not an official one. It starts from the CPCB readings now and uses ECMWF weather and Copernicus CAMS smoke and dust
      forecasts, both via Open-Meteo (CC BY 4.0).
    </>
  );
}

interface Props {
  name: string;
  forecast: Promise<TenDay | null>;
  /** Page with the full forecast for the city */
  more?: { href: string; label: string };
}

async function Loaded({ name, forecast, more }: Props) {
  const f = await forecast;
  if (!f) return null;
  return (
    <section aria-labelledby="tomorrow" className={`${BOX} grid lg:grid-cols-2 gap-x-12 gap-y-6`}>
      <div className="min-w-0 space-y-4">
        <h2 id="tomorrow" className="text-base font-bold text-white">{name} AQI tomorrow and in the next 10 days</h2>
        <p className="text-sm text-gray-300 leading-relaxed">{tomorrowSentences(name, f).join(' ')}</p>
        <p className="text-sm text-gray-300 leading-relaxed">{outlookSentences(name, f).join(' ')}</p>
        <p className="text-xs text-gray-400 leading-relaxed">
          <ForecastSource />{' '}
          {more && <Link href={more.href} className="text-emerald-400 underline">{more.label}</Link>}
        </p>
      </div>
      <div className="min-w-0">
        <TenDayChart days={f.days} caption={FORECAST_CAPTION} />
      </div>
    </section>
  );
}

/** "AQI tomorrow" for a place. The rest of the page does not wait for it. */
export function TenDayForecast(props: Props) {
  return (
    <Suspense fallback={<div className={`${BOX} min-h-[24rem] text-sm text-gray-400`}>Working out tomorrow&apos;s AQI…</div>}>
      <Loaded {...props} />
    </Suspense>
  );
}
