import React from 'react';
import Link from '@/components/Link';

const QUESTIONS = [
  { href: '/aqi-forecast/delhi', q: 'What will the AQI in Delhi be tomorrow?' },
  { href: '/aqi-forecast', q: 'What is the 10-day AQI forecast for my city?' },
  { href: '/bs4-car-allowed-in-delhi-today', q: 'Is my BS3 or BS4 car allowed in Delhi today?' },
  { href: '/grap', q: 'Which GRAP stage is in force, and what is banned?' },
  { href: '/what-time-is-aqi-lowest', q: 'What time of day is the AQI lowest?' },
  { href: '/aqi-to-cigarettes', q: 'How many cigarettes is today’s air?' },
  { href: '/cleanest-cities-in-india', q: 'Which Indian cities have the cleanest air?' },
  { href: '/most-polluted-areas-today', q: 'Which Delhi NCR areas are worst right now?' },
  { href: '/air-purifier-calculator', q: 'What size of air purifier does my room need?' },
  { href: '/learn/what-is-aqi', q: 'What is AQI, and what do the numbers mean?' },
  { href: '/learn/how-aqi-is-calculated', q: 'How is AQI calculated in India?' },
  { href: '/year-in-air-2026', q: 'How polluted was my city in 2026?' },
];

const AREAS = [
  { href: '/noida/noida-sector-62', name: 'Noida Sector 62' },
  { href: '/delhi/dwarka', name: 'Dwarka Sector 8' },
  { href: '/delhi/bawana', name: 'Bawana' },
  { href: '/gurugram/dlf-phase-4', name: 'DLF Phase 4' },
  { href: '/delhi/anand-vihar', name: 'Anand Vihar' },
  { href: '/noida/noida-sector-125', name: 'Noida Sector 125' },
  { href: '/delhi/saket', name: 'Saket' },
  { href: '/ghaziabad/ghaziabad-indirapuram', name: 'Indirapuram' },
  { href: '/faridabad/faridabad-sector-16a', name: 'Faridabad Sector 16A' },
  { href: '/noida/noida-sector-18', name: 'Noida Sector 18' },
];

/**
 * Homepage links to the pages that answer one question each. The homepage is the page Google opens most,
 * so a page linked from here is found long before one that only the sitemap or the footer mentions.
 */
export function QuickAnswers() {
  return (
    <section aria-labelledby="quick-answers" className="py-12 border-b border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <h2 id="quick-answers" className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
          Quick answers
        </h2>
        <ul className="grid grid-cols-1 md:grid-cols-2 md:gap-x-10">
          {QUESTIONS.map((x) => (
            <li key={x.href} className="border-t border-white/10">
              <Link href={x.href} className="flex items-center justify-between gap-4 py-3 text-white hover:text-emerald-400">
                <span className="font-semibold">{x.q}</span>
                <span aria-hidden="true" className="text-emerald-400">→</span>
              </Link>
            </li>
          ))}
        </ul>
        <p className="text-sm leading-loose text-gray-400">
          Popular in Delhi NCR:{' '}
          {AREAS.map((a, i) => (
            <React.Fragment key={a.href}>
              {i > 0 && ' · '}
              <Link href={a.href} className="text-gray-200 underline decoration-white/20 underline-offset-4 hover:text-emerald-400">
                {a.name}
              </Link>
            </React.Fragment>
          ))}
        </p>
      </div>
    </section>
  );
}
