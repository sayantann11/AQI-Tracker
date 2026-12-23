export interface CityPeer {
  id: string;
  aqi: number;
}

export interface NearStationReading {
  label: string;
  km: number;
  direction: string;
  aqi: number;
}

export interface StationNow {
  id: string;
  /** Time of the reading, e.g. "1 pm on 23 December" */
  when: string;
  aqi: number;
  category: string;
  pollutant: string | null;
}

export const ordinal = (n: number): string => {
  const tens = n % 100;
  if (tens >= 11 && tens <= 13) return `${n}th`;
  return `${n}${['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`;
};

/** Plain sentences placing a station's reading against its city and its neighbours. Empty when it has no live reading. */
export function stationSentences(
  name: string,
  cityName: string,
  now: StationNow | null,
  cityAvg: number | null,
  peers: CityPeer[],
  near: NearStationReading[]
): string[] {
  if (!now) return [];
  const out = [`At ${now.when}, the monitor at ${name} read AQI ${now.aqi} (${now.category})${now.pollutant ? `, mainly from ${now.pollutant}` : ''}.`];
  if (cityAvg !== null && peers.length > 1) {
    const diff = now.aqi - cityAvg;
    out.push(
      Math.abs(diff) < 5
        ? `That is about the same as the ${cityName} average of ${cityAvg}.`
        : `That is ${Math.abs(diff)} points ${diff > 0 ? 'above' : 'below'} the ${cityName} average of ${cityAvg}.`
    );
  }
  if (peers.length >= 4 && peers.some((p) => p.id === now.id)) {
    const rank = peers.filter((p) => p.aqi > now.aqi).length + 1;
    out.push(`It was the ${rank === 1 ? '' : `${ordinal(rank)} `}highest reading of the ${peers.length} ${cityName} monitors reporting then.`);
  }
  if (near.length > 0) {
    const n = near[0];
    out.push(`The nearest other monitor, ${n.label}, is ${n.km.toFixed(1)} km to the ${n.direction} and read ${n.aqi}.`);
  }
  return out;
}
