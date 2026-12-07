/** Amazon.in Associates tag. Links are search pages, so no prices or product claims are made. */
export const AMAZON_TAG = 'airscope21-21';
export const AMAZON_DISCLOSURE = 'As an Amazon Associate I earn from qualifying purchases.';

export function amazonSearchUrl(query: string): string {
  return `https://www.amazon.in/s?k=${encodeURIComponent(query)}&tag=${AMAZON_TAG}`;
}

export interface ShopLink {
  label: string;
  note: string;
  query: string;
}

export const PURIFIER_LINKS: ShopLink[] = [
  { label: 'True HEPA air purifiers', note: 'Look for H13 HEPA and the PM2.5 CADR the calculator gave you.', query: 'true hepa air purifier for home' },
  { label: 'Replacement HEPA filters', note: 'Check your model number before buying.', query: 'hepa filter replacement air purifier' },
  { label: 'N95 masks', note: 'Choose an N95 or FFP2 that fits snugly; cloth masks do little for PM2.5.', query: 'n95 mask' },
  { label: 'Indoor air quality monitors', note: 'Handy for checking the room once the purifier is running.', query: 'indoor air quality monitor pm2.5' },
];
