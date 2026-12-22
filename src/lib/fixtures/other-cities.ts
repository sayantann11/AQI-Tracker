/**
 * Indian cities outside Delhi NCR that the CPCB real-time feed covers.
 * Stations are not listed here: they come live from the feed by city name, so the pages
 * never show a station that is not actually reporting. Area coordinates are approximate centres.
 */

import { INDIA_CITY_ROWS } from './india-cities';

export interface OtherArea {
  name: string;
  latitude: number;
  longitude: number;
  description: string;
  /** Main local pollution sources. */
  sources: string;
}

export interface OtherCity {
  /** URL slug, e.g. "mumbai" */
  key: string;
  name: string;
  state: string;
  /** City names the CPCB feed may use for this city, lower case. */
  feedNames: string[];
  latitude: number;
  longitude: number;
  title: string;
  description: string;
  overview: string;
  /** Only on hand-written pages; the rest say what the live data shows and nothing more. */
  airPollutionProfile?: string;
  healthContext?: string;
  faqs: Array<{ q: string; a: string }>;
  areas: OtherArea[];
}

const faq = (city: string, worst: string, season: string): Array<{ q: string; a: string }> => [
  {
    q: `What is ${city} AQI today?`,
    a: `${city} AQI today comes live from the official CPCB and state pollution board monitoring stations. The page shows the city average of stations that reported in the last few hours, plus each station's own reading and its main pollutant.`,
  },
  {
    q: `Which part of ${city} has the worst air quality?`,
    a: worst,
  },
  {
    q: `When is the air in ${city} the worst?`,
    a: season,
  },
];

export const OTHER_CITIES: OtherCity[] = [
  {
    key: 'mumbai',
    name: 'Mumbai',
    state: 'Maharashtra',
    feedNames: ['mumbai'],
    latitude: 19.076,
    longitude: 72.8777,
    title: 'Mumbai AQI Today – Live Air Quality Index & PM2.5',
    description:
      'Live Mumbai AQI today from official CPCB and MPCB stations. Station-by-station PM2.5, PM10, health advice and the best time to open windows.',
    overview:
      'Mumbai is monitored by continuous air quality stations run by the Maharashtra Pollution Control Board (MPCB), CPCB and other agencies. The sea breeze usually keeps the air cleaner than in north India, but pollution rises when winds are weak.',
    airPollutionProfile:
      'Road traffic, construction and metro works, road dust, industrial areas such as Chembur and Mahul, and waste burning add particles. Air is usually better in the monsoon and worse from November to February, when winds weaken and cooler nights trap pollution near the ground.',
    healthContext:
      'When AQI is above 200 (Poor), people with asthma, heart or lung disease, children and older adults should limit time outdoors, avoid exercise near busy roads and wear a well-fitted N95 mask when they must go out.',
    faqs: faq(
      'Mumbai',
      "It changes with the day and the wind. Areas close to heavy traffic, construction and industry tend to read higher than breezy coastal areas. Check the station table above for today’s ranking.",
      'Usually from November to February, when sea breeze weakens and cool, calm nights hold pollution close to the ground. Monsoon months are the cleanest.'
    ),
    areas: [
      { name: 'Bandra Kurla Complex', latitude: 19.069, longitude: 72.869, description: 'Mumbai’s main business district between Bandra and Kurla.', sources: 'Heavy commuter traffic, metro and road construction, and dust from large building sites.' },
      { name: 'Worli', latitude: 19.0176, longitude: 72.818, description: 'Sea-facing central Mumbai area along the Bandra-Worli Sea Link.', sources: 'Traffic on the sea link and Annie Besant Road, plus construction in nearby mill-land redevelopments.' },
      { name: 'Colaba', latitude: 18.9067, longitude: 72.8147, description: 'South Mumbai tourist and residential area at the tip of the city.', sources: 'Tourist and commuter traffic, with sea breeze usually keeping air cleaner than inland areas.' },
      { name: 'Andheri', latitude: 19.1197, longitude: 72.8464, description: 'Large western suburb with the airport and many offices.', sources: 'Dense traffic, construction, industrial estates near Andheri East and airport activity.' },
      { name: 'Borivali', latitude: 19.2307, longitude: 72.8567, description: 'Northern suburb next to Sanjay Gandhi National Park.', sources: 'Traffic on the Western Express Highway and local construction, with the national park helping dilute pollution.' },
      { name: 'Powai', latitude: 19.1176, longitude: 72.906, description: 'Eastern suburb around Powai Lake with IT parks and the IIT campus.', sources: 'Office-park traffic, construction and road dust on Saki Vihar Road.' },
      { name: 'Chembur', latitude: 19.0522, longitude: 72.9005, description: 'Eastern suburb next to oil refineries and industrial areas.', sources: 'Refinery and industrial emissions, heavy vehicles on the Eastern Freeway and Sion-Trombay Road.' },
      { name: 'Malad', latitude: 19.1874, longitude: 72.8484, description: 'Western suburb with large residential and commercial areas.', sources: 'Traffic on the Western Express Highway, construction and nearby dumping ground burning episodes.' },
    ],
  },
  {
    key: 'kolkata',
    name: 'Kolkata',
    state: 'West Bengal',
    feedNames: ['kolkata'],
    latitude: 22.5726,
    longitude: 88.3639,
    title: 'Kolkata AQI Today – Live Air Quality Index & PM2.5',
    description:
      'Live Kolkata AQI today from official CPCB and WBPCB stations. Station-by-station PM2.5, PM10, health advice and the best time to open windows.',
    overview:
      'Kolkata is monitored by continuous stations run by the West Bengal Pollution Control Board (WBPCB) and CPCB. As part of the Indo-Gangetic plain, it sees clear winter smog while the monsoon brings the cleanest air.',
    airPollutionProfile:
      'Traffic, older diesel vehicles, coal and biomass burning, industrial areas along the Hooghly and road and construction dust are the main sources. In winter, calm cold air and low mixing heights trap pollution close to the ground.',
    healthContext:
      'On Poor and worse days (AQI above 200), children, older adults and people with breathing or heart conditions should reduce outdoor exertion, avoid busy roads in the morning and evening, and wear a well-fitted N95 mask outside.',
    faqs: faq(
      'Kolkata',
      "It changes with the day and the wind. Areas close to heavy traffic, construction and industry tend to read higher than greener or open areas. Check the station table above for today’s ranking.",
      'Mostly from November to February, when cooler, calmer weather traps pollution. Air is usually best during the monsoon.'
    ),
    areas: [
      { name: 'Salt Lake', latitude: 22.5867, longitude: 88.417, description: 'Planned eastern township (Bidhannagar) with offices and large residential blocks.', sources: 'Commuter traffic on the EM Bypass and VIP Road and construction around Sector V.' },
      { name: 'Park Street', latitude: 22.5535, longitude: 88.352, description: 'Central Kolkata restaurant and nightlife district.', sources: 'Dense traffic, restaurant fuel use and road dust.' },
      { name: 'Howrah', latitude: 22.5958, longitude: 88.2636, description: 'Industrial and transport hub across the Hooghly with the main railway terminus.', sources: 'Heavy vehicles, small industry, the bridge-approach traffic and burning of solid fuel.' },
      { name: 'Dum Dum', latitude: 22.6265, longitude: 88.3925, description: 'Northern area near the airport and Dum Dum metro.', sources: 'Airport-corridor traffic on VIP Road, industrial units and construction.' },
      { name: 'Behala', latitude: 22.4985, longitude: 88.3158, description: 'Large south-western residential area.', sources: 'Diamond Harbour Road traffic, market congestion and local construction.' },
      { name: 'New Town', latitude: 22.58, longitude: 88.48, description: 'Planned eastern township with IT offices and housing.', sources: 'Construction dust from ongoing development and traffic on the Biswa Bangla Sarani.' },
      { name: 'Garia', latitude: 22.465, longitude: 88.388, description: 'South Kolkata area at the end of the metro line.', sources: 'Traffic on the Bypass and Garia Station Road, and building work along the corridor.' },
      { name: 'Jadavpur', latitude: 22.499, longitude: 88.371, description: 'South Kolkata university area with a busy railway crossing.', sources: 'Road traffic around 8B bus stand, construction and roadside food stalls.' },
    ],
  },
  {
    key: 'bengaluru',
    name: 'Bengaluru',
    state: 'Karnataka',
    feedNames: ['bengaluru', 'bangalore'],
    latitude: 12.9716,
    longitude: 77.5946,
    title: 'Bengaluru AQI Today – Live Air Quality Index & PM2.5',
    description:
      'Live Bengaluru AQI today from official CPCB and KSPCB stations. Station-by-station PM2.5, PM10, health advice and the best time to open windows.',
    overview:
      'Bengaluru is monitored by continuous stations run by the Karnataka State Pollution Control Board (KSPCB) and CPCB. Its elevation and milder weather keep air cleaner than in north India, but busy corridors and building work still raise particles.',
    airPollutionProfile:
      'Traffic congestion, construction dust, industrial areas such as Peenya, and diesel generators are the main sources. Pollution tends to be higher in the cooler, calmer months and lower during the monsoon.',
    healthContext:
      'When AQI rises above 100 (Moderate), people with asthma or heart conditions should watch for symptoms near busy roads. Above 200 (Poor), limit outdoor exercise and wear a well-fitted N95 mask in traffic.',
    faqs: faq(
      'Bengaluru',
      "It changes with the day. Areas with heavy traffic, construction or industry tend to read higher than greener residential areas. Check the station table above for today’s ranking.",
      'Usually in the cooler months from November to February and during very dry spells, when dust and traffic emissions build up. Monsoon months are the cleanest.'
    ),
    areas: [
      { name: 'Whitefield', latitude: 12.9698, longitude: 77.75, description: 'Eastern IT hub with large tech parks and apartments.', sources: 'Heavy commuter traffic on ITPL Road and Hoodi, and active construction.' },
      { name: 'Koramangala', latitude: 12.9352, longitude: 77.6245, description: 'Central-south residential and start-up area.', sources: 'Congested roads, restaurant and office generators, and nearby flyover work.' },
      { name: 'Indiranagar', latitude: 12.9719, longitude: 77.6412, description: 'Central-east residential and market area.', sources: 'Traffic on 100 Feet Road and CMH Road, and commercial activity.' },
      { name: 'Electronic City', latitude: 12.8452, longitude: 77.6602, description: 'South Bengaluru tech and industrial area on the elevated expressway.', sources: 'Commuter traffic, industrial units and road dust.' },
      { name: 'Jayanagar', latitude: 12.9308, longitude: 77.5838, description: 'Older planned residential area in south Bengaluru with many trees.', sources: 'Market traffic and nearby flyover and metro works.' },
      { name: 'Hebbal', latitude: 13.0358, longitude: 77.597, description: 'Northern junction on the way to the airport.', sources: 'Hebbal flyover traffic, airport-road vehicles and construction.' },
      { name: 'HSR Layout', latitude: 12.9116, longitude: 77.6474, description: 'South-east residential area with many start-ups.', sources: 'Silk Board junction traffic and local construction.' },
      { name: 'Yelahanka', latitude: 13.1007, longitude: 77.5963, description: 'Northern suburb near the air force station.', sources: 'Highway traffic, construction of new layouts and dust from open plots.' },
    ],
  },
  {
    key: 'chennai',
    name: 'Chennai',
    state: 'Tamil Nadu',
    feedNames: ['chennai'],
    latitude: 13.0827,
    longitude: 80.2707,
    title: 'Chennai AQI Today – Live Air Quality Index & PM2.5',
    description:
      'Live Chennai AQI today from official CPCB and TNPCB stations. Station-by-station PM2.5, PM10, health advice and the best time to open windows.',
    overview:
      'Chennai is monitored by continuous stations run by the Tamil Nadu Pollution Control Board (TNPCB) and CPCB. The sea breeze helps keep air cleaner, but industrial north Chennai and busy roads still push readings up on some days.',
    airPollutionProfile:
      'Traffic, port and industrial activity in north Chennai such as Manali, construction dust and festival burning (Diwali firecrackers and Bhogi bonfires in January) are the main sources. Air is generally better during the monsoon.',
    healthContext:
      'On Moderate or worse days (AQI above 100), people with asthma or heart conditions should keep medication handy. Above 200 (Poor), limit outdoor exercise, avoid busy roads and wear a well-fitted N95 mask outside.',
    faqs: faq(
      'Chennai',
      "It changes with the day and the sea breeze. Areas near the industrial belt in the north and busy junctions tend to read higher than coastal areas. Check the station table above for today’s ranking.",
      'Pollution spikes around Diwali and the Bhogi festival in January, and during calm, dry spells in winter. Monsoon months are the cleanest.'
    ),
    areas: [
      { name: 'T. Nagar', latitude: 13.0418, longitude: 80.2341, description: 'Chennai’s busiest shopping district.', sources: 'Extremely dense traffic and market crowds, with idling vehicles and road dust.' },
      { name: 'Adyar', latitude: 13.0012, longitude: 80.2565, description: 'Southern residential area by the river and the IIT Madras campus.', sources: 'Traffic on Sardar Patel Road and Lattice Bridge Road, plus ongoing metro work.' },
      { name: 'Anna Nagar', latitude: 13.085, longitude: 80.2101, description: 'Large planned residential area in west Chennai.', sources: 'Traffic on the 2nd Avenue and Arcot Road corridors and metro construction.' },
      { name: 'Velachery', latitude: 12.9815, longitude: 80.218, description: 'South Chennai residential and IT corridor.', sources: 'Congested Velachery Main Road, apartment construction and generators.' },
      { name: 'Tambaram', latitude: 12.9249, longitude: 80.1, description: 'Southern suburb and railway junction.', sources: 'GST Road traffic, bus terminus activity and dust.' },
      { name: 'Guindy', latitude: 13.0067, longitude: 80.2206, description: 'Industrial estate and national park area in south-west Chennai.', sources: 'Industrial units, heavy traffic at the Guindy junction and the nearby national park diluting emissions.' },
      { name: 'Mylapore', latitude: 13.0368, longitude: 80.2676, description: 'Historic central-south neighbourhood around the Kapaleeshwarar temple.', sources: 'Narrow-street traffic, market crowds and festival-time burning.' },
      { name: 'Porur', latitude: 13.0382, longitude: 80.1565, description: 'Fast-growing western suburb.', sources: 'Porur junction traffic and large-scale building construction.' },
    ],
  },
  {
    key: 'lucknow',
    name: 'Lucknow',
    state: 'Uttar Pradesh',
    feedNames: ['lucknow'],
    latitude: 26.8467,
    longitude: 80.9462,
    title: 'Lucknow AQI Today – Live Air Quality Index & PM2.5',
    description:
      'Live Lucknow AQI today from official CPCB and UPPCB stations. Station-by-station PM2.5, PM10, health advice and the best time to open windows.',
    overview:
      'Lucknow is monitored by continuous stations run by the Uttar Pradesh Pollution Control Board (UPPCB) and CPCB. It lies in the Indo-Gangetic plain, where winter smog can last for days.',
    airPollutionProfile:
      'Vehicle traffic, construction and road dust, waste and biomass burning, and smoke from crop-residue fires in the region drive winter pollution. Calm, cold air and low mixing heights keep it close to the ground from November to February.',
    healthContext:
      'On Poor and worse days (AQI above 200), children, older adults and people with lung or heart conditions should stay indoors where they can, avoid morning and evening exercise outdoors and wear a well-fitted N95 mask outside.',
    faqs: faq(
      'Lucknow',
      "It changes with the day. Areas with heavy traffic and construction tend to read higher than open, greener areas. Check the station table above for today’s ranking.",
      'Mostly from November to February, when crop-residue smoke, cold calm weather and traffic combine. Monsoon months are usually the cleanest.'
    ),
    areas: [
      { name: 'Gomti Nagar', latitude: 26.8567, longitude: 81.01, description: 'Large planned residential and commercial area on the east bank of the Gomti.', sources: 'Traffic on Vibhuti Khand and Patrakarpuram, and ongoing construction.' },
      { name: 'Hazratganj', latitude: 26.8467, longitude: 80.9462, description: 'Central shopping and administrative district.', sources: 'Dense traffic, generators and road dust.' },
      { name: 'Aliganj', latitude: 26.8895, longitude: 80.942, description: 'North Lucknow residential and market area.', sources: 'Market traffic, local construction and road dust.' },
      { name: 'Indira Nagar', latitude: 26.87, longitude: 80.997, description: 'Residential area in north-east Lucknow.', sources: 'Congested main roads, local markets and construction.' },
      { name: 'Alambagh', latitude: 26.8056, longitude: 80.9078, description: 'South-west area around the large bus station.', sources: 'Bus station and highway traffic, and dust from roadworks.' },
      { name: 'Chowk', latitude: 26.8656, longitude: 80.9097, description: 'Old city market district.', sources: 'Narrow-lane traffic, cooking fuel and street-side burning.' },
      { name: 'Rajajipuram', latitude: 26.812, longitude: 80.87, description: 'Western residential area.', sources: 'Traffic on the western ring roads, construction and dust.' },
      { name: 'Jankipuram', latitude: 26.91, longitude: 80.94, description: 'North Lucknow residential area.', sources: 'Road traffic, construction and burning of waste.' },
    ],
  },
  {
    key: 'patna',
    name: 'Patna',
    state: 'Bihar',
    feedNames: ['patna'],
    latitude: 25.5941,
    longitude: 85.1376,
    title: 'Patna AQI Today – Live Air Quality Index & PM2.5',
    description:
      'Live Patna AQI today from official CPCB and BSPCB stations. Station-by-station PM2.5, PM10, health advice and the best time to open windows.',
    overview:
      'Patna is monitored by continuous stations run by the Bihar State Pollution Control Board (BSPCB) and CPCB. Located on the Ganga in the Indo-Gangetic plain, it is among the cities that see heavy winter smog.',
    airPollutionProfile:
      'Traffic, construction and road dust, brick kilns and waste burning in the region, and crop-residue smoke add particles. Winter calm and cold air trap them near the ground, while the monsoon clears the air.',
    healthContext:
      'On Poor and worse days (AQI above 200), children, older adults and people with lung or heart conditions should limit time outdoors, avoid exercise near busy roads and wear a well-fitted N95 mask when they must go out.',
    faqs: faq(
      'Patna',
      "It changes with the day. Areas around busy roads, construction and markets tend to read higher than open areas. Check the station table above for today’s ranking.",
      'Mostly from November to February, when cold, calm weather and regional smoke combine. Monsoon months are usually the cleanest.'
    ),
    areas: [
      { name: 'Boring Road', latitude: 25.612, longitude: 85.125, description: 'Busy central commercial and residential road.', sources: 'Heavy traffic, shop and generator use, and road dust.' },
      { name: 'Kankarbagh', latitude: 25.5937, longitude: 85.16, description: 'Large south-east residential area.', sources: 'Dense traffic on Kankarbagh Main Road, markets and construction.' },
      { name: 'Rajendra Nagar', latitude: 25.6104, longitude: 85.17, description: 'Central residential area near the railway terminal.', sources: 'Railway-station traffic, market activity and road dust.' },
      { name: 'Danapur', latitude: 25.62, longitude: 85.04, description: 'Western suburb with a cantonment area.', sources: 'Highway traffic, construction and brick kiln smoke from nearby areas.' },
      { name: 'Gandhi Maidan', latitude: 25.613, longitude: 85.1440, description: 'Central open ground surrounded by busy roads.', sources: 'Congested roads, crowd events and dust.' },
      { name: 'Patna City', latitude: 25.605, longitude: 85.23, description: 'Old walled-city area on the eastern side.', sources: 'Narrow-lane traffic, cooking fuel and waste burning.' },
      { name: 'Phulwari Sharif', latitude: 25.56, longitude: 85.085, description: 'South-west area on the way to the airport and rural belt.', sources: 'Traffic, construction and burning in nearby farmland.' },
      { name: 'Bailey Road', latitude: 25.6150, longitude: 85.105, description: 'Western arterial road with offices and hospitals.', sources: 'Heavy daytime traffic and construction along the road.' },
    ],
  },
];

/** Every other city the CPCB feed covers. Text is short on purpose: the page is built from live readings. */
export const INDIA_CITIES: OtherCity[] = INDIA_CITY_ROWS.map(([key, name, state, latitude, longitude]) => {
  // "Aurangabad" is a city in Maharashtra and another in Bihar
  const label = key.endsWith('-bihar') ? `${name} (Bihar)` : name;
  const where = state === name ? 'India' : state;
  return {
    key,
    name: label,
    state,
    feedNames: [name.toLowerCase()],
    latitude,
    longitude,
    title: `${label} AQI Today – Live Air Quality Index & PM2.5`,
    description: `Live ${name} AQI today from official CPCB stations in ${name}, ${where}. PM2.5, main pollutant, the last 7 days, and how ${name} ranks among Indian cities.`,
    overview: `Live air quality in ${name}, ${where}, from the official monitoring stations that report to the Central Pollution Control Board (CPCB).`,
    faqs: [],
    areas: [],
  };
});

/** Hand-written cities first, then the rest of India. */
export const ALL_OTHER_CITIES: OtherCity[] = [...OTHER_CITIES, ...INDIA_CITIES];

export const OTHER_CITY_BY_KEY: Record<string, OtherCity> = Object.fromEntries(ALL_OTHER_CITIES.map((c) => [c.key, c]));

const FEED_NAME_TO_CITIES = new Map<string, OtherCity[]>();
for (const c of ALL_OTHER_CITIES) for (const n of c.feedNames) FEED_NAME_TO_CITIES.set(n, [...(FEED_NAME_TO_CITIES.get(n) ?? []), c]);

/** City key for a feed row. The state only matters when two cities share a name. */
export function feedCityKey(city: string, state: string): string | undefined {
  const hits = FEED_NAME_TO_CITIES.get(city.trim().toLowerCase());
  if (!hits) return undefined;
  if (hits.length === 1) return hits[0].key;
  return hits.find((c) => c.state.toLowerCase() === state.trim().toLowerCase())?.key;
}

/** Slug used in /<city>/<slug> URLs and share cards. */
export const areaSlug = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export function findOtherArea(slug: string): { city: OtherCity; area: OtherArea } | undefined {
  for (const city of OTHER_CITIES) {
    const area = city.areas.find((a) => areaSlug(a.name) === slug);
    if (area) return { city, area };
  }
  return undefined;
}

export function findAreaInCity(cityKey: string, slug: string): { city: OtherCity; area: OtherArea } | undefined {
  const city = OTHER_CITY_BY_KEY[cityKey];
  const area = city?.areas.find((a) => areaSlug(a.name) === slug);
  return city && area ? { city, area } : undefined;
}
