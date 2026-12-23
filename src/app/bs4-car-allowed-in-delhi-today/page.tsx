import type { Metadata } from 'next';
import Link from '@/components/Link';
import { Navigation } from '@/components/Navigation';
import { Footer } from '@/components/Footer';
import { VehicleChecker } from '@/components/VehicleChecker';
import { GRAP_STATUS } from '@/config/grap';
import { formatIstDate } from '@/lib/grap/schedule';
import { RULE_SOURCES, WINTER_RULES_CHECKED, istToday, outsideBanOn, vehicleVerdict, type Bs, type Fuel, type Kind, type Place, type Registered } from '@/lib/grap/winter-rules';
import { getSiteUrl } from '@/lib/site';

/** The answer depends on the date (the entry ban starts and ends by itself), so it is worked out again every hour. */
export const revalidate = 3600;

const siteUrl = getSiteUrl();
const url = `${siteUrl}/bs4-car-allowed-in-delhi-today`;
const title = 'Is BS4 Allowed in Delhi Today? BS3, BS4 Petrol and Diesel Check';
const description =
  'Check if your BS3, BS4 or BS6 car or bike is allowed in Delhi, Noida or Gurugram today. Covers UP and Haryana numbers, petrol, diesel, CNG, GRAP and fines.';

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: url },
  openGraph: { title, description, url, type: 'website' },
  twitter: { card: 'summary', title, description },
};

const ROWS: [label: string, kind: Kind, fuel: Fuel, bs: Bs][] = [
  ['BS6 car, petrol or diesel', 'car', 'petrol', 'BS6'],
  ['BS4 petrol car', 'car', 'petrol', 'BS4'],
  ['BS4 diesel car', 'car', 'diesel', 'BS4'],
  ['BS3 petrol car', 'car', 'petrol', 'BS3'],
  ['BS3 diesel car', 'car', 'diesel', 'BS3'],
  ['BS4 bike or scooter', 'bike', 'petrol', 'BS4'],
  ['BS4 CNG or any electric', 'car', 'cng', 'BS4'],
];
const COLUMNS: [label: string, registered: Registered, place: Place][] = [
  ['Delhi number, in Delhi', 'delhi', 'delhi'],
  ['Other number, in Delhi', 'outside', 'delhi'],
  ['Noida, Gurugram and nearby', 'outside', 'ncr'],
];
const WORD = { yes: 'Allowed', no: 'Not allowed', depends: 'Depends on age' };
const COLOR = { yes: 'text-emerald-300', no: 'text-rose-300', depends: 'text-amber-200' };

export default function VehicleRulesPage() {
  const today = istToday();
  const stage = GRAP_STATUS.stage;
  const entryBan = outsideBanOn(today);
  const checked = WINTER_RULES_CHECKED < GRAP_STATUS.checkedOn ? WINTER_RULES_CHECKED : GRAP_STATUS.checkedOn;
  const say = (kind: Kind, fuel: Fuel, bs: Bs, registered: Registered, place: Place = 'delhi') =>
    vehicleVerdict({ kind, fuel, bs, registered, place }, stage, today);
  const yn = { yes: 'Yes.', no: 'No.', depends: 'It depends on its age.' };
  const both = (kind: Kind, fuel: Fuel, bs: Bs) => {
    const d = say(kind, fuel, bs, 'delhi');
    const o = say(kind, fuel, bs, 'outside');
    return `With a Delhi number: ${yn[d.answer].toLowerCase()} ${d.reason} With a number from any other state: ${yn[o.answer].toLowerCase()} ${o.reason}`;
  };

  const faqs = [
    { q: 'Is a BS4 petrol car allowed in Delhi today?', a: both('car', 'petrol', 'BS4') },
    { q: 'Is a BS4 diesel car allowed in Delhi today?', a: both('car', 'diesel', 'BS4') },
    { q: 'Is a BS3 petrol car allowed in Delhi?', a: both('car', 'petrol', 'BS3') },
    {
      q: 'Is a BS4 car allowed in Noida or Gurugram?',
      a: `Petrol: ${yn[say('car', 'petrol', 'BS4', 'outside', 'ncr').answer].toLowerCase()} Diesel: ${yn[say('car', 'diesel', 'BS4', 'outside', 'ncr').answer].toLowerCase()} Delhi’s entry ban stops at the Delhi border. In Noida, Greater Noida, Gurugram, Ghaziabad, Faridabad and Sonipat only GRAP limits apply, and those bar BS3 petrol and BS4 diesel cars from Stage III.`,
    },
    { q: 'Can I drive through Delhi without stopping?', a: 'Not in a petrol or diesel vehicle below BS6 with a number from another state, between 1 November and 31 January. Delhi Traffic Police says the ban also applies to journeys passing through. Use the Eastern or Western Peripheral Expressway.' },
    { q: 'What is the fine?', a: 'News reports put it at up to ₹20,000, and the vehicle can be impounded, which adds towing and parking charges. We have not found an official notice with the amount for the winter entry ban.' },
    { q: 'How do I know if my car is BS4 or BS6?', a: 'Look for "Emission norms" on your registration certificate, or in the vehicle details on the mParivahan app. Cars sold new from April 2020 are BS6. Cars sold in Delhi NCR between 2010 and 2020 are usually BS4.' },
    { q: 'When does the entry ban end?', a: 'On 31 January 2027. The Delhi government’s order repeats it every winter from 1 November to 31 January. The Delhi High Court declined to pause it on 2 November 2026, and a challenge is still before the court.' },
  ];

  const jsonLd = [
    { '@context': 'https://schema.org', '@type': 'WebPage', name: title, url, inLanguage: 'en-IN', dateModified: `${checked}T00:00:00+05:30` },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: siteUrl },
        { '@type': 'ListItem', position: 2, name: 'Is my car allowed in Delhi?', item: url },
      ],
    },
    { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#090d12]">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <Navigation />
      <main className="flex-1 w-full max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-14">
        <header className="space-y-4">
          <h1 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight text-balance">Is your BS4 or BS3 car allowed in Delhi today?</h1>
          <p className="text-lg text-gray-300 max-w-2xl">
            {entryBan
              ? 'If it is petrol or diesel and registered outside Delhi, it must be BS6 until 31 January. '
              : 'The winter entry ban on vehicles from other states is off. It runs from 1 November to 31 January. '}
            {stage ? `GRAP Stage ${stage} is in force` : 'No GRAP stage is in force'}
            {stage === 'III' || stage === 'IV' ? ', so BS3 petrol and BS4 diesel cars are barred too.' : ', so there is no extra GRAP limit on cars.'}
          </p>
          <p className="text-sm text-gray-400">Rules last checked {formatIstDate(checked)}.</p>
        </header>

        <VehicleChecker stage={stage} today={today} />

        <section aria-labelledby="table" className="space-y-4">
          <h2 id="table" className="text-2xl font-bold text-white">All vehicles, today</h2>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[34rem] text-left">
              <thead className="text-sm text-gray-400">
                <tr>
                  <th scope="col" className="py-2 pr-4 font-normal">Vehicle</th>
                  {COLUMNS.map(([label]) => <th key={label} scope="col" className="py-2 pr-4 font-normal">{label}</th>)}
                </tr>
              </thead>
              <tbody>
                {ROWS.map(([label, kind, fuel, bs]) => (
                  <tr key={label} className="border-t border-white/10">
                    <th scope="row" className="py-3 pr-4 font-semibold text-white">{label}</th>
                    {COLUMNS.map(([c, registered, place]) => {
                      const { answer } = say(kind, fuel, bs, registered, place);
                      return <td key={c} className={`py-3 pr-4 ${COLOR[answer]}`}>{WORD[answer]}</td>;
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-sm text-gray-400 max-w-2xl">
            For private vehicles. Goods vehicles, buses and taxis have their own rules. Emergency vehicles and some others are exempt.
          </p>
        </section>

        <section aria-labelledby="why" className="space-y-4 max-w-2xl">
          <h2 id="why" className="text-2xl font-bold text-white">Three rules decide it</h2>
          <ol className="list-decimal pl-5 space-y-3 text-gray-300 leading-relaxed">
            <li><strong className="text-white">The winter entry ban.</strong> The Delhi government keeps out petrol and diesel vehicles from other states that are below BS6, from 1 November to 31 January. It does not depend on the day&apos;s AQI.</li>
            <li><strong className="text-white">GRAP.</strong> When CAQM orders Stage III or IV, BS3 petrol and BS4 diesel cars are barred in Delhi and the nearby districts, including cars with a Delhi number. <Link href="/grap" className="text-emerald-400 underline">See today&apos;s stage</Link>.</li>
            <li><strong className="text-white">Age.</strong> In Delhi NCR, BS3 and older petrol vehicles over 15 years old and diesel ones over 10 can be impounded. The Supreme Court protects BS4 and newer vehicles from action based on age alone.</li>
          </ol>
        </section>

        <section aria-labelledby="faq" className="space-y-6 max-w-2xl">
          <h2 id="faq" className="text-2xl font-bold text-white">Questions</h2>
          {faqs.map((f) => (
            <div key={f.q} className="space-y-1">
              <h3 className="font-semibold text-white">{f.q}</h3>
              <p className="text-gray-300 leading-relaxed">{f.a}</p>
            </div>
          ))}
        </section>

        <section aria-labelledby="sources" className="space-y-3 max-w-2xl text-sm text-gray-400">
          <h2 id="sources" className="text-lg font-bold text-white">Sources</h2>
          <ul className="list-disc pl-5 space-y-1.5">
            {RULE_SOURCES.map((s) => (
              <li key={s.url}><a href={s.url} target="_blank" rel="noopener noreferrer" className="underline hover:text-white">{s.label}</a></li>
            ))}
          </ul>
          <p>
            This is a plain-language guide, not legal advice, and orders can change at short notice. The Delhi Traffic Police helpline is 1095.
            For the air itself, see <Link href="/delhi" className="underline hover:text-white">live Delhi AQI</Link>.
          </p>
        </section>
      </main>
      <Footer />
    </div>
  );
}
