import { GRAP_STATUS } from '@/config/grap';
import { lastReviewed } from './grap/schedule';
import { WINTER_RULES_CHECKED } from './grap/winter-rules';
import { CITY_HOURS } from './city-hours';
import { DELHI_NCR_STATIONS } from './fixtures/delhi-stations';
import { FORECAST_CITIES, MAIN_FORECAST_CITIES } from './forecast-cities';
import { stationPath } from './localities';
import { PAGE_DATES, STATION_HISTORY_UPDATED } from './page-dates';
import { stationSearchName } from './station-label';
import { stationYear } from './station-year';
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
      path: '/aqi-forecast',
      title: 'AQI forecast for tomorrow and the next 10 days',
      summary: `The AQI to expect in ${FORECAST_CITIES.length} Indian cities, tested against official readings from this autumn.`,
      updated: PAGE_DATES['aqi-forecast'].updated,
    },
    ...FORECAST_CITIES.slice(0, MAIN_FORECAST_CITIES).map((c) => ({
      path: `/aqi-forecast/${c.key}`,
      title: `${c.name} AQI tomorrow and 10-day forecast`,
      summary: `The expected AQI in ${c.name} for each of the next 10 days with its likely range, tomorrow's AQI by area, and how often the forecast was right.`,
      updated: PAGE_DATES['aqi-forecast'].updated,
    })),
    {
      path: '/cleanest-cities-in-india',
      title: 'Cleanest cities in India by AQI',
      summary: 'Cities ranked by today’s official readings and by their average PM2.5 over 2026.',
      updated: PAGE_DATES['cleanest-cities-in-india'].updated,
    },
    {
      path: '/what-time-is-aqi-lowest',
      title: 'What time is the AQI lowest in Delhi and other cities?',
      summary: `The cleanest and worst hours of the day in ${CITY_HOURS.length} Indian cities, from a year of official hourly readings.`,
      updated: PAGE_DATES['what-time-is-aqi-lowest'].updated,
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
    ...DELHI_NCR_STATIONS.flatMap((s) => {
      const path = stationPath(s);
      const year = stationYear(s.id);
      if (!path || !year) return [];
      const name = stationSearchName(s);
      return [{
        path,
        title: `${name}: live AQI, 2026 history and the cleanest hours`,
        summary: `PM2.5 at ${name} month by month in 2026, its worst and cleanest days, and the hours when the air is usually cleanest in winter.`,
        updated: STATION_HISTORY_UPDATED,
      }];
    }),
  ];
  return list.sort((a, b) => b.updated.localeCompare(a.updated));
}
