/**
 * Single source of truth for the public site URL and brand.
 * Order: explicit NEXT_PUBLIC_SITE_URL (a real custom domain) -> airscope.online.
 */
export const SITE_NAME = 'AirScope India';
export const SITE_TAGLINE = 'Live Delhi NCR Air Quality (AQI) Tracker';
export const DEFAULT_SITE_URL = 'https://airscope.online';

export function getSiteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL;
  // 'airscope-india.onrender.com' was a placeholder that never existed; ignore it if it is still set somewhere
  // Platform preview domains are ignored too, so canonical links, the sitemap and share cards always use the real domain.
  if (
    explicit &&
    !explicit.includes('localhost') &&
    !explicit.includes('airscope-india.onrender.com') &&
    !explicit.includes('.vercel.app')
  ) {
    return explicit.replace(/\/+$/, '');
  }
  return DEFAULT_SITE_URL;
}

export const SITE_URL = getSiteUrl();
export const CONTACT_EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL || 'sayantann11@gmail.com';
