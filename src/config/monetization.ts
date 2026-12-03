/**
 * Monetization settings in one place.
 * NEXT_PUBLIC_AMAZON_TAG must be YOUR Amazon Associates tracking id (e.g. yourname-21).
 * When it is empty, product links still work but earn nothing, which is safer than crediting a wrong tag.
 */
export const AMAZON_TAG = (process.env.NEXT_PUBLIC_AMAZON_TAG || '').trim();

/** Build an Amazon India product link from an ASIN, with the tag when configured. */
export function amazonLink(asin: string): string {
  const base = `https://www.amazon.in/dp/${asin}`;
  return AMAZON_TAG ? `${base}?tag=${encodeURIComponent(AMAZON_TAG)}` : base;
}
