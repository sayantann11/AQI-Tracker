'use client';

import React from 'react';
import Link from '@/components/Link';
import { Wind, ExternalLink, BookOpen, ShieldCheck } from 'lucide-react';
import { SupportAirScope } from '@/components/SupportAirScope';

/** Kept as plain text so the footer (a client component) does not pull the whole city data file into the browser. */
export const OTHER_CITY_LINKS: Array<[key: string, name: string]> = [
  ['mumbai', 'Mumbai'],
  ['kolkata', 'Kolkata'],
  ['bengaluru', 'Bengaluru'],
  ['chennai', 'Chennai'],
  ['lucknow', 'Lucknow'],
  ['patna', 'Patna'],
];

export const Footer: React.FC = () => {
  return (
    <footer className="w-full bg-[#070a0e] border-t border-white/10 text-gray-400 text-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-10">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-8">
          {/* Brand Column */}
          <div className="lg:col-span-1 space-y-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center">
                <Wind className="w-4 h-4 text-emerald-400" />
              </div>
              <span className="font-extrabold text-base text-white tracking-tight">AirScope India</span>
            </div>
            <p className="text-gray-400 text-xs leading-relaxed">
              Live air quality for cities across India, from the official monitoring stations of CPCB and the state
              pollution boards.
            </p>
            <p className="text-[11px] text-gray-400 italic">"Know the air around you."</p>
          </div>

          {/* Quick Locality Links: Delhi */}
          <div className="space-y-2.5">
            <span className="font-bold text-white uppercase font-mono text-[11px] tracking-wider">
              Delhi Localities
            </span>
            <ul className="space-y-1.5 text-xs">
              <li>
                <Link href="/delhi/anand-vihar" className="hover:text-emerald-400 transition-colors">
                  Anand Vihar AQI
                </Link>
              </li>
              <li>
                <Link href="/delhi/dwarka" className="hover:text-emerald-400 transition-colors">
                  Dwarka Sector 8 AQI
                </Link>
              </li>
              <li>
                <Link href="/delhi/rohini" className="hover:text-emerald-400 transition-colors">
                  Rohini Sector 16 AQI
                </Link>
              </li>
              <li>
                <Link href="/delhi/ito" className="hover:text-emerald-400 transition-colors">
                  ITO AQI
                </Link>
              </li>
              <li>
                <Link href="/delhi/punjabi-bagh" className="hover:text-emerald-400 transition-colors">
                  Punjabi Bagh AQI
                </Link>
              </li>
              <li>
                <Link href="/delhi" className="text-emerald-400 hover:underline transition-colors font-medium">
                  All 18 Delhi CAAQMS Stations →
                </Link>
              </li>
            </ul>
          </div>

          {/* NCR Satellite Cities */}
          <div className="space-y-2.5">
            <span className="font-bold text-white uppercase font-mono text-[11px] tracking-wider">
              NCR Satellite Cities
            </span>
            <ul className="space-y-1.5 text-xs">
              <li>
                <Link href="/noida" className="hover:text-emerald-400 transition-colors">
                  Noida AQI Live
                </Link>
              </li>
              <li>
                <Link href="/noida/noida-sector-62" className="hover:text-emerald-400 transition-colors">
                  Noida Sector 62 AQI
                </Link>
              </li>
              <li>
                <Link href="/gurugram" className="hover:text-emerald-400 transition-colors">
                  Gurugram AQI Live
                </Link>
              </li>
              <li>
                <Link href="/ghaziabad" className="hover:text-emerald-400 transition-colors">
                  Ghaziabad AQI Live
                </Link>
              </li>
              <li>
                <Link href="/faridabad" className="hover:text-emerald-400 transition-colors">
                  Faridabad AQI Live
                </Link>
              </li>
            </ul>
          </div>

          {/* Knowledge Centre */}
          <div className="space-y-2.5">
            <span className="font-bold text-white uppercase font-mono text-[11px] tracking-wider">
              Knowledge Centre
            </span>
            <ul className="space-y-1.5 text-xs">
              <li>
                <Link href="/learn/what-is-aqi" className="hover:text-emerald-400 transition-colors">
                  What is AQI?
                </Link>
              </li>
              <li>
                <Link href="/learn/pm25-vs-pm10" className="hover:text-emerald-400 transition-colors">
                  PM2.5 vs PM10 Guide
                </Link>
              </li>
              <li>
                <Link href="/learn/indian-aqi-categories" className="hover:text-emerald-400 transition-colors">
                  India AQI Categories
                </Link>
              </li>
              <li>
                <Link href="/learn/how-aqi-is-calculated" className="hover:text-emerald-400 transition-colors">
                  How AQI is Calculated
                </Link>
              </li>
              <li>
                <Link href="/what-time-is-aqi-lowest" className="hover:text-emerald-400 transition-colors">
                  What Time Is AQI Lowest?
                </Link>
              </li>
              <li>
                <Link href="/learn/air-pollution-health-effects" className="hover:text-emerald-400 transition-colors">
                  Health Effects & Masks
                </Link>
              </li>
              <li>
                <Link href="/learn" className="text-emerald-400 hover:underline transition-colors font-medium">
                  View All Guides →
                </Link>
              </li>
            </ul>
          </div>

          {/* Standards & Transparency */}
          <div className="space-y-2.5">
            <span className="font-bold text-white uppercase font-mono text-[11px] tracking-wider">
              Data Governance
            </span>
            <ul className="space-y-1.5 text-xs">
              <li>
                <a
                  href="https://data.gov.in/catalog/real-time-air-quality-index"
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-white transition-colors flex items-center gap-1"
                >
                  <span>CPCB Open Data</span>
                  <ExternalLink className="w-3 h-3 text-gray-400" />
                </a>
              </li>
              <li>
                <a
                  href="https://data.gov.in/government-open-data-license-india"
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-white transition-colors flex items-center gap-1"
                >
                  <span>GODL India License</span>
                  <ExternalLink className="w-3 h-3 text-gray-400" />
                </a>
              </li>
              <li>
                <a
                  href="https://cpcb.nic.in"
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-white transition-colors flex items-center gap-1"
                >
                  <span>CPCB Official Portal</span>
                  <ExternalLink className="w-3 h-3 text-gray-400" />
                </a>
              </li>
              <li>
                <Link href="/air-purifiers" className="hover:text-white transition-colors">
                  Air Purifier Guide
                </Link>
              </li>
              <li>
                <Link href="/#affiliates" className="hover:text-white transition-colors">
                  Affiliate Disclosure
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <nav aria-label="AQI in other cities" className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
          <span className="font-bold text-white uppercase font-mono text-[11px] tracking-wider">Other Cities</span>
          {OTHER_CITY_LINKS.map(([key, name]) => (
            <Link key={key} href={`/${key}`} className="hover:text-emerald-400 transition-colors">
              {name} AQI
            </Link>
          ))}
        </nav>

        <SupportAirScope compact />

        {/* Mandatory GODL Attribution & Legal Disclaimer */}
        <div className="border-t border-white/10 pt-6 space-y-2 text-[11px] text-gray-400 leading-relaxed">
          <p>
            <strong className="text-gray-300">Mandatory Data Attribution:</strong> Real-time air quality readings are
            sourced from the Continuous Ambient Air Quality Monitoring Station (CAAQMS) network published by the Central
            Pollution Control Board (CPCB), Ministry of Environment, Forest and Climate Change (MoEFCC), Government of
            India, and participating State Pollution Control Boards (DPCC, UPPCB, HSPCB) via the Open Government Data (OGD)
            Platform India (data.gov.in) under the{' '}
            <a
              href="https://data.gov.in/government-open-data-license-india"
              target="_blank"
              rel="noreferrer"
              className="text-emerald-400 underline underline-offset-2"
            >
              Government Open Data License – India (GODL)
            </a>
            .
          </p>
          <p>
            <strong className="text-gray-300">No Implied Endorsement:</strong> In compliance with GODL licensing conditions,
            the Government of India, CPCB, and contributing departments do not endorse AirScope India, this website, or any
            commercial products featured herein. Where a station is offline we may show a clearly marked atmospheric-model estimate
            (Copernicus CAMS via Open-Meteo, CC BY 4.0); additional station data comes from OpenAQ.
          </p>
        </div>

        {/* Bottom Bar */}
        <div className="border-t border-white/5 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] text-gray-400">
          <div>
            © {new Date().getFullYear()} AirScope India. Live AQI for cities across India.
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <Link href="/cities" className="hover:text-white">All Cities and Areas</Link>
            <span>•</span>
            <Link href="/most-polluted-cities-in-india" className="hover:text-white">India Ranking</Link>
            <span>•</span>
            <Link href="/aqi-forecast" className="hover:text-white">10-Day AQI Forecast</Link>
            <span>•</span>
            <Link href="/year-in-air-2026" className="hover:text-white">Year in Air 2026</Link>
            <span>•</span>
            <Link href="/cleanest-cities-in-india" className="hover:text-white">Cleanest Cities</Link>
            <span>•</span>
            <Link href="/grap" className="hover:text-white">GRAP Stage Today</Link>
            <span>•</span>
            <Link href="/bs4-car-allowed-in-delhi-today" className="hover:text-white">BS4 Car Check</Link>
            <span>•</span>
            <Link href="/aqi-to-cigarettes" className="hover:text-white">AQI to Cigarettes</Link>
            <span>•</span>
            <Link href="/most-polluted-areas-today" className="hover:text-white">Delhi NCR Ranking</Link>
            <span>•</span>
            <Link href="/learn" className="hover:text-white">Knowledge Centre</Link>
            <span>•</span>
            <Link href="/air-purifier-calculator" className="hover:text-white">Purifier Calculator</Link>
            <span>•</span>
            <Link href="/air-purifiers" className="hover:text-white">Purifier Guide</Link>
            <span>•</span>
            <Link href="/embed" className="hover:text-white">AQI Widget</Link>
            <span>•</span>
            <Link href="/delhi" className="hover:text-white">Delhi Stations</Link>
            <span>•</span>
            <Link href="/noida" className="hover:text-white">Noida Stations</Link>
            <span>•</span>
            <Link href="/about" className="hover:text-white">About</Link>
            <span>•</span>
            <Link href="/privacy" className="hover:text-white">Privacy</Link>
            <span>•</span>
            <Link href="/terms" className="hover:text-white">Terms</Link>
            <span>•</span>
            <Link href="/disclaimer" className="hover:text-white">Disclaimer</Link>
            <span>•</span>
            <Link href="/contact" className="hover:text-white">Contact</Link>
          </div>
        </div>
      </div>
    </footer>
  );
};
