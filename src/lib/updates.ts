import { GRAP_STATUS } from '@/config/grap';
import { lastReviewed } from './grap/schedule';
import { WINTER_RULES_CHECKED } from './grap/winter-rules';
import { PAGE_DATES } from './page-dates';
import { YEAR_META } from './year-in-air';

export interface SiteUpdate {
  path: string;
  title: string;
  summary: string;
  /** YYYY-MM-DD in India, the last real change to the page */
  updated: string;
}

/** New and changed pages, newest first. This is the site's feed (/feed.xml), which Google is told about on every deploy. */
export function siteUpdates(): SiteUpdate[] {
  const stage = GRAP_STATUS.stage;
  const list: SiteUpdate[] = [
    {
      path: '/grap',
      title: stage ? `GRAP Stage ${stage} is in force in Delhi NCR` : 'No GRAP stage is in force in Delhi NCR',
      summary: `${GRAP_STATUS.change} What is banned, what is allowed and which vehicles are stopped.`,
      updated: lastReviewed(GRAP_STATUS),
    },
    {
      path: '/bs4-car-allowed-in-delhi-today',
      title: 'Is my BS3 or BS4 car allowed in Delhi today?',
      summary: 'Pick your fuel, BS stage and where the car is registered to see whether it can run in Delhi today, with the fine and the official source.',
      updated: WINTER_RULES_CHECKED,
    },
    {
      path: '/cleanest-cities-in-india',
      title: 'Cleanest cities in India by AQI',
      summary: 'Cities ranked by today’s official readings and by their average PM2.5 over 2026.',
      updated: PAGE_DATES['cleanest-cities-in-india'].updated,
    },
    {
      path: '/aqi-to-cigarettes',
      title: 'AQI to cigarettes calculator',
      summary: 'What an AQI reading equals in cigarettes a day, and why an app and CPCB can show different numbers for the same air.',
      updated: PAGE_DATES['aqi-to-cigarettes'].updated,
    },
    {
      path: '/year-in-air-2026',
      title: 'Year in Air 2026: how polluted was your city?',
      summary: 'Average PM2.5, best and worst days and month-by-month readings for Indian cities in 2026, from official monitors.',
      updated: YEAR_META.built,
    },
    {
      path: '/learn/indian-aqi-categories',
      title: 'India’s six AQI categories explained',
      summary: 'What Good, Satisfactory, Moderate, Poor, Very Poor and Severe mean, and what to do at each level.',
      updated: PAGE_DATES['learn/indian-aqi-categories'].updated,
    },
  ];
  return list.sort((a, b) => b.updated.localeCompare(a.updated));
}
