import type { StationMetadata } from './delhi-stations';

/**
 * Where each monitor stands. Only pages on the server read this file; the registry itself also goes to the browser.
 *
 * Sources: Newslaundry's visit to 25 Delhi monitors (31 December 2024), the inspection of 13 of them in the Comptroller
 * and Auditor General's 2021 report on Delhi's vehicle pollution (Annexure I), DPCC's tender for the six monitors that
 * opened on 9 February 2026, and reports on the 13 that opened on 13 October 2026. Distances come from the feed's
 * coordinates.
 */
export const SITES: Record<string, string> = {
  'delhi-anand-vihar': 'It stands in the parking area of Anand Vihar metro station, next to the interstate bus terminal and a road full of heavy vehicles.',
  'delhi-dwarka-sec8': 'It stands on the campus of the National Institute of Malaria Research in Sector 8.',
  'delhi-rohini-sec16': 'It stands at Shaheed Sukhdev College of Business Studies in Sector 16.',
  'delhi-ito': 'It stands at the ITO crossing, where Bahadur Shah Zafar Marg meets Vikas Marg.',
  'delhi-ashok-vihar': 'It stands at Satyawati College.',
  'delhi-bawana': 'It stands behind Maharshi Valmiki Hospital in Pooth Khurd, near a sewage treatment plant.',
  'delhi-mandir-marg': 'It stands at the N.P. Boys Senior Secondary School.',
  'delhi-punjabi-bagh': 'It stands at the Sarvodaya Kanya Vidyalaya, a government girls’ school.',
  'delhi-rk-puram': 'It stands at the Kendriya Vidyalaya in Sector 2, with trees on three sides.',
  'delhi-jahangirpuri': 'It stands at the Industrial Training Institute (ITI).',
  'delhi-okhla-ph2': 'It stands on the DITE technical campus in the Okhla Phase II industrial area.',
  'delhi-sonia-vihar': 'It stands at the Sonia Vihar water treatment plant.',
  'delhi-patparganj': 'It stands at the Mother Dairy plant.',
  'delhi-vivek-vihar': 'It stands at the Industrial Training Institute (ITI) of Shahdara.',
  'delhi-wazirpur': 'It stands on the Skill and Entrepreneurship University campus in the Wazirpur industrial area.',
  'delhi-jln-stadium': 'It stands at Jawaharlal Nehru Stadium, near Lodhi Road.',
  'delhi-dilshad-garden': 'It stands on the campus of the Institute of Human Behaviour and Allied Sciences (IHBAS).',
  'delhi-burari': 'It stands at Burari Crossing on the Outer Ring Road. The monitor called Burari is a different one, further north.',
  'station-delhi-burari': 'It is a newer monitor than the one at Burari Crossing on the Outer Ring Road, which is further south.',
  'station-delhi-aya-nagar': 'Aya Nagar is at the southern edge of Delhi, on the road to Gurugram.',
  'station-delhi-chandni-chowk': 'Chandni Chowk is the main market street of Old Delhi.',
  'station-delhi-commonwealth-sports-complex': 'It stands at the Commonwealth Sports Complex, about 600 m north-west of the Akshardham temple.',
  'station-delhi-crri-mathura-road': 'It stands at the Central Road Research Institute (CRRI) on Mathura Road.',
  'station-delhi-cantonment-area': 'The CPCB feed calls it Cantonment Area.',
  'station-delhi-dtu': 'It stands on the campus of Delhi Technological University on Bawana Road, north of Rohini.',
  'station-delhi-dr-karni-singh-shooting-range': 'It stands at the shooting range between Tughlakabad and the Asola wildlife sanctuary.',
  'station-delhi-igi-airport-t3': 'It stands at Terminal 3 of Indira Gandhi International Airport.',
  'station-delhi-ignou-maidan-garhi': 'It stands on the campus of the Indira Gandhi National Open University (IGNOU). A second monitor, called Maidan Garhi, is about 2.3 km further south.',
  'station-delhi-maidan-garhi': 'A second monitor stands on the IGNOU campus, about 2.3 km further north.',
  'station-delhi-iit-delhi': 'It stands at the Indian Institute of Technology (IIT) Delhi in Hauz Khas.',
  'station-delhi-imd-lodhi-road': 'It stands at the headquarters of the India Meteorological Department (IMD), the national weather service.',
  'station-delhi-lodhi-road': 'A second monitor stands at the headquarters of the India Meteorological Department, about 900 m away.',
  'station-delhi-jnu': 'It stands on the campus of Jawaharlal Nehru University (JNU).',
  'station-delhi-major-dhyan-chand-national-stadium': 'It stands at Major Dhyan Chand National Stadium, about 800 m east of India Gate.',
  'station-delhi-mundka': 'The Nangloi monitor is only about 250 m away.',
  'station-delhi-nangloi': 'The Mundka monitor is only about 250 m away.',
  'station-delhi-najafgarh': 'It stands at the government Ayurvedic hospital in Khera Dabar, about 7 km south-west of Najafgarh town.',
  'station-delhi-narela': 'It stands at the Industrial Training Institute (ITI) in Narela.',
  'station-delhi-nehru-nagar': 'It stands at PGDAV College in Sriniwaspuri.',
  'station-delhi-nih-narela': 'It stands at the National Institute of Homoeopathy (NIH) in Narela.',
  'station-delhi-north-campus': 'It stands on the North Campus of the University of Delhi.',
  'station-delhi-nsit-dwarka': 'It stands on the main campus of Netaji Subhas University of Technology (NSUT), formerly NSIT, in Dwarka Sector 3.',
  'station-delhi-nsut-jaffarpur': 'It stands on the west campus of Netaji Subhas University of Technology (NSUT) at Jaffarpur, west of Najafgarh.',
  'station-delhi-pusa': 'A second monitor at Pusa, run by the Indian Institute of Tropical Meteorology, is less than 100 m away.',
  'station-delhi-pusa-iitm': 'A second monitor at Pusa, run by the Delhi Pollution Control Committee, is less than 100 m away.',
  'station-delhi-sirifort': 'It stands at a government school in Shahpur Jat.',
  'station-delhi-sri-aurobindo-marg': 'It stands at the National Institute of Tuberculosis and Respiratory Diseases, near the Qutub Minar.',
  'station-delhi-uttam-nagar': 'It stands in Hastsal, on the north side of Uttam Nagar.',
  'noida-sec62': 'Sector 62 lies along NH-9 and the Delhi-Meerut Expressway, near the Ghaziabad border.',
  'noida-sec125': 'Sector 125, the sector of Amity University, lies along the Noida-Greater Noida Expressway.',
  'gr-noida-kp5': 'It stands in Knowledge Park V, the part of the city that most people call Greater Noida West or Noida Extension.',
  'station-greater-noida-gaur-yamuna-city': 'Gaur Yamuna City is a township on the Yamuna Expressway, south of Greater Noida.',
  'station-greater-noida-shiv-nadar-university': 'It stands on the campus of Shiv Nadar University in Dadri.',
  'gurugram-teri-gram': 'It stands on the campus of the energy institute TERI at Gwal Pahari.',
  'gurugram-gwal-pahari': 'It stands at the National Institute of Solar Energy (NISE) at Gwal Pahari.',
  'station-faridabad-new-industrial-town': 'NIT is short for New Industrial Town.',
  'ghaziabad-loni': 'Loni has three official monitors. The other two are at the new tehsil office and in Ved Vihar.',
  'station-ghaziabad-new-tehsil-loni': 'Loni has three official monitors. This one is at the new tehsil office.',
  'station-ghaziabad-ved-vihar-loni': 'Loni has three official monitors. This one is in Ved Vihar.',
  'station-ghaziabad-wave-city': 'Wave City is a township by the highway to Hapur, east of central Ghaziabad.',
};

/** What Newslaundry's reporters found around the monitor in 2024. India's rules ask for 20 m from trees and an open side to the wind. */
export const SURROUNDINGS: Record<string, string> = {
  'delhi-anand-vihar': 'trees on two sides',
  'delhi-dwarka-sec8': 'trees on three sides, the nearest about 2 m away',
  'delhi-rohini-sec16': 'trees on three sides, the nearest under 3 m away',
  'delhi-bawana': 'trees on two sides, the nearest about 7 m away',
  'delhi-mandir-marg': 'trees on three sides, with branches over the monitor',
  'delhi-punjabi-bagh': 'trees on three sides, the nearest 5 m away, and a road about 10 m away',
  'delhi-rk-puram': 'a large banyan tree over the monitor and more trees on two sides',
  'delhi-jahangirpuri': 'a three-storey building a few metres away',
  'delhi-wazirpur': 'trees on one side, the nearest 3 m away, and a road close by',
  'delhi-jln-stadium': 'trees within 10 m on both sides',
  'station-delhi-dr-karni-singh-shooting-range': 'trees on two sides, the nearest about 6 m away',
  'station-delhi-dtu': 'trees on three sides, the nearest 8 m away',
  'station-delhi-major-dhyan-chand-national-stadium': 'the branches of a peepal tree over the monitor',
  'station-delhi-najafgarh': 'trees on three sides, with branches over the monitor',
  'station-delhi-narela': 'trees on three sides, the nearest 2 m away, and a building on the fourth',
  'station-delhi-nsit-dwarka': 'thick tree cover on three sides',
  'station-delhi-pusa': 'trees on two sides, the nearest 5 m away, and a road close by',
  'station-delhi-sirifort': 'a four-storey building on one side and trees on two others',
};

export const SURROUNDINGS_SOURCE = 'https://www.newslaundry.com/2024/12/31/exclusive-delhi-aqi-data-is-unreliable-air-monitors-flout-norms-blocked-by-trees';

/** Six monitors that Delhi opened on 9 February 2026 and 13 that it opened on 13 October 2026 */
const FEBRUARY = ['cantonment-area', 'commonwealth-sports-complex', 'ignou-maidan-garhi', 'jnu', 'nsut-jaffarpur', 'talkatora-garden'];
const OCTOBER = [
  'badarpur', 'burari', 'chhawla', 'ghoga', 'ghummanhera', 'jharoda-kalan', 'karala', 'maidan-garhi', 'nangloi', 'nih-narela',
  'tikri-kalan', 'uttam-nagar', 'vasundhara-enclave',
];

/** What is worth knowing about a monitor: where it stands and, for the new ones, when it opened. */
export function stationSite(id: string): string[] {
  const short = id.replace('station-delhi-', '');
  const opened = FEBRUARY.includes(short)
    ? ['It is one of six monitors that Delhi opened in February 2026.']
    : OCTOBER.includes(short)
      ? ['It is one of 13 monitors that Delhi opened in October 2026.']
      : [];
  return [...(SITES[id] ? [SITES[id]] : []), ...opened];
}

/** Questions that only make sense for one place */
export const STATION_FAQS: Partial<Record<StationMetadata['id'], Array<{ q: string; a: string }>>> = {
  'delhi-dwarka-sec8': [
    {
      q: 'Which monitor covers the other Dwarka sectors?',
      a: 'Dwarka has two official monitors: this one in Sector 8, in the south, and one at NSUT in Sector 3, about 6 km to the north-west. For the sectors in between, look at both. Streets with heavy traffic or construction can be worse than either shows.',
    },
  ],
};
