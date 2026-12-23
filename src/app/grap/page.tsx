import type { Metadata } from 'next';
import Link from '@/components/Link';
import { Navigation } from '@/components/Navigation';
import { Footer } from '@/components/Footer';
import { ArrowLeft, ShieldAlert, Activity, ExternalLink } from 'lucide-react';
import { getSiteUrl } from '@/lib/site';
import { GRAP_STATUS } from '@/config/grap';
import {
  CAQM_URL,
  GRAP_STAGES,
  REVISION_2026_URL,
  atAGlance,
  compareStages,
  formatIstDate,
  indicativeStage,
  lastReviewed,
  stageInfo,
  stagesInForce,
} from '@/lib/grap/schedule';
import { WINTER_RULES_CHECKED, constructionBanOn, istToday, outsideBanOn } from '@/lib/grap/winter-rules';
import { getSnapshotForTarget } from '@/lib/server/live';

/** Rendered per request so the live AQI panel uses the newest copy of the feed. */
export const dynamic = 'force-dynamic';

const siteUrl = getSiteUrl();
const pageUrl = `${siteUrl}/grap`;

function headline(): string {
  return GRAP_STATUS.stage ? `GRAP Stage ${GRAP_STATUS.stage}` : 'No GRAP stage';
}

export async function generateMetadata(): Promise<Metadata> {
  const s = GRAP_STATUS.stage;
  const title = s
    ? `GRAP Stage Today in Delhi NCR: Stage ${s} (${stageInfo(s).name}) and What's Banned`
    : 'GRAP Stage Today in Delhi NCR: No Stage in Force';
  const description = s
    ? `GRAP Stage ${s} is in force in Delhi NCR since ${formatIstDate(GRAP_STATUS.changedOn)}. See what it means for schools, construction, cars, trucks and offices, with live Delhi AQI.`
    : `No GRAP stage is in force in Delhi NCR since ${formatIstDate(GRAP_STATUS.changedOn)}. See what each stage bans and the live Delhi AQI.`;
  return {
    title,
    description,
    alternates: { canonical: pageUrl },
    openGraph: { title, description, url: pageUrl, type: 'website' },
    twitter: { card: 'summary', title, description },
  };
}

function formatIstTime(iso: string): string | null {
  const t = Date.parse(iso);
  if (!Number.isFinite(t)) return null;
  return new Date(t).toLocaleString('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
    day: 'numeric',
    month: 'short',
    timeZone: 'Asia/Kolkata',
  });
}

const STAGE_STYLE: Record<string, string> = {
  I: 'border-orange-500/40 bg-orange-500/10 text-orange-300',
  II: 'border-red-500/40 bg-red-500/10 text-red-300',
  III: 'border-rose-400/50 bg-rose-500/10 text-rose-300',
  IV: 'border-purple-400/50 bg-purple-500/10 text-purple-300',
  none: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300',
};

export default async function GrapPage() {
  const status = GRAP_STATUS;
  const current = status.stage ? stageInfo(status.stage) : null;
  const inForce = stagesInForce(status.stage);
  const today = istToday();
  const glance = atAGlance(status.stage, today);

  const snapshot = await getSnapshotForTarget('city', 'delhi').catch(() => null);
  const hint = snapshot ? indicativeStage(snapshot.aqi) : null;
  const hintVsOfficial = snapshot ? compareStages(hint, status.stage) : 0;
  const updatedAt = snapshot ? formatIstTime(snapshot.updated) : null;

  const faqs = [
    {
      q: 'What is the GRAP stage in Delhi today?',
      a: current
        ? `GRAP Stage ${current.stage} (${current.name}) is in force across Delhi NCR. The latest change took effect on ${formatIstDate(status.changedOn)}: ${status.change} Actions of all lower stages also apply.`
        : `No GRAP stage is in force across Delhi NCR. The latest change took effect on ${formatIstDate(status.changedOn)}: ${status.change}`,
    },
    {
      q: 'Are schools closed under GRAP?',
      a: 'GRAP does not close schools outright. At Stage III, schools in Delhi, Gurugram, Faridabad, Ghaziabad and Gautam Buddh Nagar run hybrid classes up to Class V. At Stage IV, hybrid classes extend to Classes VI to IX and XI. Parents can choose online classes. Education departments can order more on their own.',
    },
    {
      q: 'Is construction banned under GRAP?',
      a: 'At Stages I and II, construction continues with dust control rules. At Stage III, dust-raising work such as excavation, demolition and brickwork stops, with exemptions for essential public projects. At Stage IV, linear public projects such as highways and flyovers stop too. Separately, the Delhi government bans all construction and demolition in Delhi from 10 December to 20 January every winter, with exemptions for essential public and emergency work.',
    },
    {
      q: 'Is odd-even in force in Delhi?',
      a: 'Odd-even is not an automatic GRAP rule. It is one of the emergency steps states may consider at Stage IV.',
    },
    {
      q: 'Who decides the GRAP stage?',
      a: "The GRAP Sub-Committee of the Commission for Air Quality Management (CAQM) invokes and revokes stages. It looks at Delhi's daily AQI from CPCB and at IMD and IITM forecasts, and can act before the AQI crosses a threshold.",
    },
    {
      q: 'Which AQI levels match each GRAP stage?',
      a: 'Stage I covers AQI 201 to 300 (Poor), Stage II covers 301 to 400 (Very Poor), Stage III covers 401 to 450 (Severe) and Stage IV covers AQI above 450 (Severe+).',
    },
  ];

  const webPageJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: `${headline()} in Delhi NCR today`,
    url: pageUrl,
    dateModified: `${lastReviewed(status)}T00:00:00+05:30`,
    inLanguage: 'en-IN',
    about: {
      '@type': 'Thing',
      name: 'Graded Response Action Plan (GRAP) for Delhi NCR',
    },
    isPartOf: { '@type': 'WebSite', name: 'AirScope India', url: siteUrl },
  };

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: siteUrl },
      { '@type': 'ListItem', position: 2, name: 'GRAP stage today', item: pageUrl },
    ],
  };

  const faqJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a },
    })),
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#090d12]">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(webPageJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }} />

      <Navigation />

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-gray-400">
          <Link href="/" className="hover:text-emerald-400 flex items-center gap-1">
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Home</span>
          </Link>
          <span>/</span>
          <span className="text-white font-medium">GRAP stage today</span>
        </nav>

        <header className="space-y-3">
          <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">GRAP Stage in Delhi NCR Today</h1>
          <p className="text-sm sm:text-base text-gray-300 max-w-3xl leading-relaxed">
            The Graded Response Action Plan (GRAP) is the set of anti-pollution rules CAQM switches on in Delhi NCR as air
            quality gets worse. Here is the stage in force, what it means for schools, construction, vehicles and offices, and
            the live Delhi AQI.
          </p>
        </header>

        {/* Official stage */}
        <section
          aria-labelledby="stage-now"
          className={`rounded-2xl border p-6 sm:p-8 space-y-4 ${STAGE_STYLE[status.stage ?? 'none']}`}
        >
          <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider">
            <ShieldAlert className="w-4 h-4" />
            <span>In force across Delhi NCR (CAQM order)</span>
          </div>
          <h2 id="stage-now" className="text-3xl sm:text-4xl font-extrabold text-white">
            {current ? `Stage ${current.stage}: ${current.name}` : 'No GRAP stage in force'}
          </h2>
          <p className="text-sm text-gray-200 leading-relaxed">{status.change}</p>
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            <div>
              <dt className="text-xs text-gray-400">Last changed</dt>
              <dd className="text-white font-semibold">{formatIstDate(status.changedOn)}</dd>
            </div>
            <div>
              <dt className="text-xs text-gray-400">Last checked against CAQM notices</dt>
              <dd className="text-white font-semibold">{formatIstDate(status.checkedOn)}</dd>
            </div>
          </dl>
          <p className="text-xs text-gray-300">
            <a href={status.sourceUrl} target="_blank" rel="noopener noreferrer" className="underline inline-flex items-center gap-1">
              Read the official notice <ExternalLink className="w-3 h-3" />
            </a>{' '}
            · CAQM can change the stage at any hour.{' '}
            <a href={CAQM_URL} target="_blank" rel="noopener noreferrer" className="underline">
              Check CAQM
            </a>{' '}
            for orders issued after the date above.
          </p>
        </section>

        {/* At a glance */}
        <section aria-labelledby="glance" className="space-y-4">
          <h2 id="glance" className="text-xl font-bold text-white">
            What {current ? `Stage ${current.stage}` : 'this'} means for you
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {glance.map((g) => (
              <div key={g.topic} className="p-5 rounded-2xl bg-[#0e141f] border border-white/10 space-y-2">
                <h3 className="text-sm font-bold text-white">{g.topic}</h3>
                <p className="text-xs text-gray-300 leading-relaxed">{g.answer}</p>
              </div>
            ))}
          </div>
        </section>

        {outsideBanOn(today) && (
          <section aria-labelledby="winter" className="space-y-3 max-w-3xl">
            <h2 id="winter" className="text-xl font-bold text-white">Delhi&apos;s own winter bans, on top of GRAP</h2>
            <p className="text-sm sm:text-base text-gray-300 leading-relaxed">
              These come from a Delhi government order and stay on even when CAQM lowers the GRAP stage.
            </p>
            <ul className="list-disc pl-5 space-y-2 text-sm sm:text-base text-gray-300 leading-relaxed">
              <li>
                <strong className="text-white">Until 31 January:</strong> petrol and diesel vehicles registered outside Delhi cannot enter
                unless they are BS6. CNG and electric vehicles can.
              </li>
              {constructionBanOn(today) && (
                <li>
                  <strong className="text-white">Until 20 January:</strong> all construction and demolition in Delhi is banned, and so are
                  vehicles bringing in building material. Essential public and emergency work is exempt.
                </li>
              )}
              <li>
                <strong className="text-white">All year:</strong> petrol pumps in Delhi may sell fuel only to vehicles with a valid PUC certificate.
              </li>
            </ul>
            <Link href="/bs4-car-allowed-in-delhi-today" className="inline-block text-sm sm:text-base text-emerald-400 hover:underline font-semibold">
              Check whether your car is allowed in Delhi today →
            </Link>
            <p className="text-xs text-gray-400">Checked {formatIstDate(WINTER_RULES_CHECKED)}.</p>
          </section>
        )}

        {/* Indicative AQI */}
        <section aria-labelledby="aqi-now" className="p-6 rounded-2xl bg-[#0e141f] border border-white/10 space-y-3">
          <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-cyan-300">
            <Activity className="w-4 h-4" />
            <span>Live Delhi AQI (unofficial guide)</span>
          </div>
          <h2 id="aqi-now" className="text-lg font-bold text-white">
            {snapshot
              ? `Delhi AQI now: ${snapshot.aqi} (${snapshot.category.label})`
              : 'Live Delhi AQI is loading slowly right now'}
          </h2>
          {snapshot ? (
            <>
              <p className="text-sm text-gray-300 leading-relaxed">
                {hint
                  ? `This reading is in the Stage ${hint} range (${stageInfo(hint).range}).`
                  : 'This reading is below the Stage I range (AQI 201 and above).'}{' '}
                {hintVsOfficial > 0
                  ? 'That is higher than the stage in force, so CAQM may tighten the rules if the air stays this bad.'
                  : hintVsOfficial < 0
                    ? 'That is lower than the stage in force. CAQM usually waits for the air to stay better before it revokes a stage.'
                    : 'That matches the stage in force.'}
              </p>
              <p className="text-xs text-gray-400 leading-relaxed">
                This is not CAQM&apos;s order. It is the current average of {snapshot.basis.replace(/^Average of /, '')}
                {updatedAt ? `, updated ${updatedAt} IST` : ''}. CAQM decides using the CPCB daily bulletin and forecasts, so
                its stage can differ from this hour&apos;s reading.
              </p>
            </>
          ) : (
            <p className="text-sm text-gray-300">The official feed did not answer in time. The stage above is not affected.</p>
          )}
          <Link href="/delhi" className="inline-block text-xs text-emerald-400 hover:underline font-semibold">
            See live AQI for every Delhi station →
          </Link>
        </section>

        {/* Rules in force */}
        {inForce.length > 0 && (
          <section aria-labelledby="in-force" className="space-y-4">
            <h2 id="in-force" className="text-xl font-bold text-white">
              Rules in force now
            </h2>
            <p className="text-xs text-gray-400">
              A higher stage keeps every rule of the stages below it, so all of these apply.
            </p>
            {inForce.map((s) => (
              <div key={s.stage} className="p-5 rounded-2xl bg-[#0e141f] border border-white/10 space-y-3">
                <h3 className="text-sm font-bold text-white">
                  Stage {s.stage}: {s.name} ({s.range})
                </h3>
                <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm text-gray-300 leading-relaxed">
                  {s.actions.map((a) => (
                    <li key={a}>{a}</li>
                  ))}
                </ul>
              </div>
            ))}
          </section>
        )}

        {/* Protecting yourself */}
        <section className="p-5 rounded-2xl bg-[#0e141f] border border-white/10 space-y-2">
          <h2 className="text-base font-bold text-white">Protecting yourself while GRAP is on</h2>
          <p className="text-sm text-gray-300 leading-relaxed">
            Any GRAP stage means the air is at least Poor. Keep windows shut, run a purifier sized for the room, and wear
            an N95 outdoors.
          </p>
          <Link href="/air-purifiers" className="inline-block text-xs text-emerald-400 hover:underline font-semibold">
            Which air purifier and mask to buy →
          </Link>
        </section>

        {/* All stages */}
        <section aria-labelledby="all-stages" className="space-y-4">
          <h2 id="all-stages" className="text-xl font-bold text-white">
            All four GRAP stages
          </h2>
          <div className="overflow-x-auto rounded-2xl border border-white/10">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-white/5 text-gray-300">
                <tr>
                  <th className="px-4 py-3 font-semibold">Stage</th>
                  <th className="px-4 py-3 font-semibold">Air quality</th>
                  <th className="px-4 py-3 font-semibold">AQI range</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody>
                {GRAP_STAGES.map((s) => {
                  const active = inForce.some((x) => x.stage === s.stage);
                  return (
                    <tr key={s.stage} className="border-t border-white/10 text-gray-200">
                      <td className="px-4 py-3 font-bold text-white">Stage {s.stage}</td>
                      <td className="px-4 py-3">{s.name}</td>
                      <td className="px-4 py-3">{s.range}</td>
                      <td className={`px-4 py-3 ${active ? 'text-amber-300 font-semibold' : 'text-gray-400'}`}>
                        {active ? 'In force' : 'Not in force'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {GRAP_STAGES.filter((s) => !inForce.some((x) => x.stage === s.stage)).map((s) => (
            <details key={s.stage} className="p-5 rounded-2xl bg-[#0e141f] border border-white/10">
              <summary className="cursor-pointer text-sm font-bold text-white">
                What Stage {s.stage} ({s.name}) would add
              </summary>
              <ul className="mt-3 list-disc pl-5 space-y-1.5 text-xs sm:text-sm text-gray-300 leading-relaxed">
                {s.actions.map((a) => (
                  <li key={a}>{a}</li>
                ))}
              </ul>
            </details>
          ))}
          <p className="text-xs text-gray-400 leading-relaxed">
            This is a plain-language summary of CAQM&apos;s GRAP schedule, including the{' '}
            <a href={REVISION_2026_URL} target="_blank" rel="noopener noreferrer" className="underline">
              changes approved in September 2026
            </a>
            . The orders on the{' '}
            <a href={CAQM_URL} target="_blank" rel="noopener noreferrer" className="underline">
              CAQM website
            </a>{' '}
            are the legal text.
          </p>
        </section>

        {/* FAQ */}
        <section aria-labelledby="faq" className="space-y-4 pt-4 border-t border-white/10">
          <h2 id="faq" className="text-lg font-bold text-white">
            Frequently asked questions
          </h2>
          <div className="space-y-4">
            {faqs.map((f) => (
              <div key={f.q} className="p-5 rounded-xl bg-[#0e141f] border border-white/10">
                <h3 className="font-semibold text-sm text-white mb-2">{f.q}</h3>
                <p className="text-xs text-gray-300 leading-relaxed">{f.a}</p>
              </div>
            ))}
          </div>
        </section>

        <div className="pt-4 border-t border-white/10 space-y-3">
          <h2 className="text-sm font-bold text-white">Live AQI across NCR</h2>
          <div className="flex flex-wrap gap-2 text-xs">
            {[
              ['/delhi', 'Delhi AQI'],
              ['/noida', 'Noida AQI'],
              ['/gurugram', 'Gurugram AQI'],
              ['/ghaziabad', 'Ghaziabad AQI'],
              ['/faridabad', 'Faridabad AQI'],
              ['/learn/indian-aqi-categories', 'India AQI categories'],
              ['/learn/delhi-pollution-guide', 'Why Delhi smog gets so bad'],
            ].map(([href, label]) => (
              <Link
                key={href}
                href={href}
                className="px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-gray-300 hover:text-white transition-colors"
              >
                {label} →
              </Link>
            ))}
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
