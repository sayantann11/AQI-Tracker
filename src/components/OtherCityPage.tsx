import React from 'react';
import Link from '@/components/Link';
import { ShopLinks } from '@/components/ShopLinks';
import type { StationMeasurement } from '@/types/aqi';
import { Navigation } from '@/components/Navigation';
import { Footer } from '@/components/Footer';
import { AdSlot } from '@/components/AdSlot';
import { LiveAQISection } from '@/components/addons/LiveAQISection';
import { MapPin, ShieldCheck, Wind } from 'lucide-react';
import { getSiteUrl } from '@/lib/site';
import { getCityBoard, getIndiaRanking } from '@/lib/server/cities';
import { OTHER_CITIES, areaSlug, type OtherCity } from '@/lib/fixtures/other-cities';
import { rankSentences } from '@/lib/aqi/india-ranking';
import { summarizeWeek } from '@/lib/aqi/area-insights';
import { fetchPastPm25 } from '@/lib/providers/forecast';
import { calculateDistanceKm } from '@/lib/utils/geo';
import { WeekPattern } from '@/components/WeekPattern';
import { TenDayForecast } from '@/components/TenDayForecast';
import { forecastLink } from '@/lib/forecast-cities';
import { cityTenDay } from '@/lib/server/ten-day';
import { CityHours } from '@/components/CityHours';
import { liveCityFaqs } from '@/lib/aqi/city-faqs';
import { monitorPath } from '@/lib/localities';
import { yearFor } from '@/lib/year-in-air';
import { isActive } from '@/lib/aqi/board';

const time = (iso: string) =>
  new Date(iso).toLocaleString('en-IN', { hour: 'numeric', minute: '2-digit', day: 'numeric', month: 'short', timeZone: 'Asia/Kolkata' });

function StationCard({ s }: { s: StationMeasurement }) {
  const active = isActive(s);
  const page = monitorPath(s);
  const pm25 = s.pollutants?.pm25?.value;
  return (
    <div className="p-5 rounded-2xl bg-[#0e141f] border border-white/10 space-y-3">
      <div className="flex items-start justify-between gap-2">
        <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded bg-white/5 text-gray-300 border border-white/10">
          Agency: {s.agency ?? 'CPCB'}
        </span>
        <span className={`text-xs font-mono ${active ? 'text-emerald-400' : 'text-amber-300'}`}>{active ? '● Reporting' : '● Delayed'}</span>
      </div>
      <h3 className="font-bold text-base text-white">
        {page ? <Link href={page} className="hover:text-emerald-400">{s.name} AQI</Link> : s.name}
      </h3>
      {s.aqi !== null ? (
        <div className="flex items-baseline gap-3">
          <span className="text-3xl font-extrabold font-mono text-white">{s.aqi}</span>
          <span
            className="px-2 py-0.5 rounded-md text-[11px] font-mono font-bold uppercase border"
            style={{ backgroundColor: s.category.bgColor, color: s.category.textColor, borderColor: s.category.borderColor }}
          >
            {s.category.label}
          </span>
        </div>
      ) : (
        <p className="text-sm text-gray-400">No reading right now.</p>
      )}
      <div className="text-[11px] font-mono text-gray-400 border-t border-white/5 pt-2 space-y-0.5">
        {pm25 != null && <p>PM2.5: {Math.round(pm25)} µg/m³</p>}
        {s.prominentPollutant && <p>Main pollutant: {s.pollutants[s.prominentPollutant]?.formula ?? s.prominentPollutant}</p>}
        <p>Updated {time(s.lastUpdated)} IST</p>
      </div>
    </div>
  );
}

/** City page for a city outside Delhi NCR: live station table straight from the CPCB feed. */
export async function OtherCityPage({ city }: { city: OtherCity }) {
  const siteUrl = getSiteUrl();
  const [board, ranking, past] = await Promise.all([
    getCityBoard(city),
    getIndiaRanking(),
    fetchPastPm25(city.latitude, city.longitude),
  ]);
  const week = summarizeWeek(past);
  const standing = rankSentences(ranking, city.key);
  const nearby = ranking
    .filter((r) => r.key !== city.key)
    .map((r) => ({ ...r, km: Math.round(calculateDistanceKm(city.latitude, city.longitude, r.lat, r.lng)) }))
    .sort((a, b) => a.km - b.km)
    .slice(0, 8);
  const stations = board
    ? [...board.stations].sort((a, b) => (b.aqi ?? -1) - (a.aqi ?? -1))
    : [];
  const summary = board?.summary;

  const faqs = city.faqs.length > 0 ? city.faqs : liveCityFaqs(city, board, week);
  const year = yearFor(city.key);

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: siteUrl },
      { '@type': 'ListItem', position: 2, name: `${city.name} AQI`, item: `${siteUrl}/${city.key}` },
    ],
  };
  const faqJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#090d12]">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }} />
      <Navigation />

      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-10 space-y-10">
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-gray-400">
          <Link href="/" className="hover:text-emerald-400">Home</Link>
          <span>/</span>
          <span className="text-white font-medium">{city.name}</span>
        </nav>

        <LiveAQISection target={{ kind: 'city', id: city.key }} pagePath={`/${city.key}`} title={`${city.name} AQI right now`} />

        <TenDayForecast name={city.name} forecast={cityTenDay(city.key)} more={forecastLink(city.key)} />

        <div className="space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-xs font-mono text-emerald-400">
            <span>{city.state}</span>
            {summary && (
              <>
                <span>•</span>
                <span>{summary.stationCount} CPCB network station{summary.stationCount === 1 ? '' : 's'}</span>
              </>
            )}
          </div>
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-white tracking-tight">{city.name} Air Quality Index (AQI) Live</h1>
          <p className="text-sm sm:text-base text-gray-300 max-w-3xl leading-relaxed">{city.overview}</p>
          {summary && summary.avgAqi !== null && summary.maxStation && summary.minStation && (
            <p className="text-sm text-gray-300 max-w-3xl leading-relaxed">
              Right now the {city.name} average is <strong className="text-white">{summary.avgAqi}</strong> across{' '}
              {summary.activeStationCount} reporting station{summary.activeStationCount === 1 ? '' : 's'}.
              {summary.activeStationCount > 1 && (
                <>
                  {' '}The highest reading is <strong className="text-white">{summary.maxStation.aqi}</strong> at {summary.maxStation.name} and
                  the lowest is <strong className="text-white">{summary.minStation.aqi}</strong> at {summary.minStation.name}.
                </>
              )}
            </p>
          )}
        </div>

        {(standing.length > 0 || year) && (
          <section className="rounded-xl border border-white/10 bg-[#0e141f] p-5 space-y-3">
            <h2 className="text-base font-bold text-white">How {city.name} compares</h2>
            {standing.length > 0 && <p className="text-sm text-gray-300 leading-relaxed">{standing.join(' ')}</p>}
            <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
              <Link href="/most-polluted-cities-in-india" className="text-emerald-400 hover:underline">All cities ranked →</Link>
              {year && (
                <Link href={`/year-in-air-2026/${city.key}`} className="text-emerald-400 hover:underline">
                  {city.name}&apos;s year in air: about {year.cigarettes.toLocaleString('en-IN')} cigarettes →
                </Link>
              )}
            </div>
          </section>
        )}

        <div className="space-y-4">
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <MapPin className="w-5 h-5 text-emerald-400" />
            <span>Monitoring stations in {city.name}</span>
          </h2>
          {stations.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {stations.map((s) => (
                <StationCard key={s.id} s={s} />
              ))}
            </div>
          ) : (
            <p className="text-sm text-gray-400 rounded-xl border border-white/10 bg-[#0e141f] p-5">
              The official feed has no station readings for {city.name} at the moment. Please check back shortly.
            </p>
          )}
        </div>

        {week && <WeekPattern name={city.name} week={week} />}

        <CityHours cityKey={city.key} name={city.name} />

        {city.areas.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-lg font-bold text-white">AQI in {city.name} areas</h2>
          <p className="text-xs text-gray-400">These areas have no official monitor, so we estimate their AQI from the nearest CPCB stations.</p>
          <div className="flex flex-wrap gap-2 text-xs">
            {city.areas.map((a) => (
              <Link
                key={a.name}
                href={`/${city.key}/${areaSlug(a.name)}`}
                className="px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-gray-200"
              >
                {a.name}
              </Link>
            ))}
          </div>
        </div>
        )}

        {city.airPollutionProfile && city.healthContext && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
          <div className="p-6 rounded-2xl bg-[#0e141f] border border-white/10 space-y-3">
            <h3 className="font-bold text-base text-white flex items-center gap-2">
              <Wind className="w-4 h-4 text-emerald-400" />
              <span>Pollution profile and seasons</span>
            </h3>
            <p className="text-xs text-gray-300 leading-relaxed">{city.airPollutionProfile}</p>
          </div>
          <div className="p-6 rounded-2xl bg-[#0e141f] border border-white/10 space-y-3">
            <h3 className="font-bold text-base text-white flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>Health precautions</span>
            </h3>
            <p className="text-xs text-gray-300 leading-relaxed">{city.healthContext}</p>
          </div>
        </div>
        )}

        {nearby.length > 0 && (
          <div className="space-y-3">
            <h2 className="text-lg font-bold text-white">AQI in cities near {city.name}</h2>
            <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-sm">
              {nearby.map((n) => (
                <li key={n.key}>
                  <Link
                    href={`/${n.key}`}
                    className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-gray-200"
                  >
                    <span>
                      {n.name} <span className="block text-xs text-gray-400">{n.km} km away</span>
                    </span>
                    <span className="font-mono font-bold" style={{ color: n.color }}>{n.aqi}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}

        {faqs.length > 0 && (
        <div className="space-y-4 pt-4 border-t border-white/10">
          <h2 className="text-lg font-bold text-white">Frequently asked questions</h2>
          {faqs.map((f) => (
            <div key={f.q} className="p-5 rounded-xl bg-[#0e141f] border border-white/10">
              <h3 className="font-semibold text-sm text-white mb-2">{f.q}</h3>
              <p className="text-xs text-gray-300 leading-relaxed">{f.a}</p>
            </div>
          ))}
        </div>
        )}

        {summary && summary.avgAqi !== null && summary.avgAqi > 200 && (
          <ShopLinks title={`Recommended purifiers and N95 masks for ${city.name}`} />
        )}

        <div className="pt-4 border-t border-white/10 space-y-3">
          <h3 className="text-sm font-bold text-white">More air quality pages</h3>
          <div className="flex flex-wrap gap-2 text-xs">
            {OTHER_CITIES.filter((c) => c.key !== city.key).map((c) => (
              <Link key={c.key} href={`/${c.key}`} className="px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-gray-300 hover:text-white">
                {c.name} AQI
              </Link>
            ))}
            <Link href="/cities" className="px-3 py-1.5 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/20 text-emerald-400">All cities</Link>
            <Link href="/delhi" className="px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-gray-300 hover:text-white">Delhi AQI</Link>
            <Link href="/air-purifier-calculator" className="px-3 py-1.5 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/20 text-emerald-400">Air purifier calculator</Link>
            <Link href="/learn/indian-aqi-categories" className="px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-gray-300 hover:text-white">AQI categories</Link>
          </div>
        </div>

        <p className="text-xs text-gray-500">
          Source: CPCB (Central Pollution Control Board) real-time data via data.gov.in. Station readings are from official CAAQMS stations and
          may be delayed by an hour or more. General guidance, not medical advice. <Link href="/disclaimer" className="underline">Disclaimer</Link>
        </p>
      </main>
      <AdSlot slotId="city-infeed" format="in-feed" />
      <Footer />
    </div>
  );
}
