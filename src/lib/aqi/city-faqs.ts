import type { BoardSummary } from './board';
import { dayLabel, hourLabel, type WeekSummary } from './area-insights';
import { getAQICategory } from './category';

/** Questions people search for, answered only from what the live data says. */
export function liveCityFaqs(
  city: { name: string },
  board: { summary: BoardSummary; stations: Array<{ name: string }> } | null,
  week: WeekSummary | null
): Array<{ q: string; a: string }> {
  const out: Array<{ q: string; a: string }> = [];
  const s = board?.summary;
  if (s && s.avgAqi !== null) {
    const cat = getAQICategory(s.avgAqi);
    out.push({
      q: `What is the AQI in ${city.name} today?`,
      a: `${city.name}'s AQI was ${s.avgAqi} (${cat.label}) at the latest reading, from ${s.activeStationCount} official station${s.activeStationCount === 1 ? '' : 's'}. ${cat.healthStatement}`,
    });
    out.push({ q: `Is it safe to go outside in ${city.name} today?`, a: `${cat.actionAdvice} ${cat.sensitiveGroupAdvice}` });
  }
  if (board) {
    const names = board.stations.map((x) => x.name);
    out.push({
      q: `Where is the air measured in ${city.name}?`,
      a: `The CPCB network lists ${names.length === 1 ? 'one station' : `${names.length} stations`} here: ${names.join(', ')}. Air near a busy road or factory can be worse than at the station.`,
    });
  }
  if (week) {
    out.push({
      q: `What time of day is the air cleanest in ${city.name}?`,
      a: `Over the last week it was usually cleanest around ${hourLabel(week.cleanestHour)} and dirtiest around ${hourLabel(week.dirtiestHour)}. The worst day was ${dayLabel(week.worst.date)}. This comes from an air quality model, so use it for the pattern.`,
    });
  }
  return out;
}
