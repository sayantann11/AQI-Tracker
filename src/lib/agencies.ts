/** Full names of the agencies that run monitors in the CPCB network */
const NAMES: Record<string, string> = {
  CPCB: 'Central Pollution Control Board',
  DPCC: 'Delhi Pollution Control Committee',
  HSPCB: 'Haryana State Pollution Control Board',
  IITM: 'Indian Institute of Tropical Meteorology',
  IMD: 'India Meteorological Department',
  UPPCB: 'Uttar Pradesh Pollution Control Board',
};

/** "Delhi Pollution Control Committee (DPCC)", or the short name alone when we don't know the full one */
export const agencyName = (short: string): string => (NAMES[short] ? `${NAMES[short]} (${short})` : short);
