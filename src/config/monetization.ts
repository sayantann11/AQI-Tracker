/**
 * Every money setting for the site in one place.
 *
 * AMAZON_TAG: your Amazon Associates tracking id for amazon.in (it ends in -21; Associates Central shows it at the
 *   top right). Every Amazon link on the site gets `tag=<this>` added. While it is '' the links still work but earn
 *   nothing, which is safer than crediting a tag that is not yours. NEXT_PUBLIC_AMAZON_TAG in Vercel overrides it.
 *
 * UPI_ID / UPI_PAYEE_NAME: where the "Support AirScope" tip button sends money. Set UPI_ID to '' to hide the button.
 *   If you change either value, regenerate public/upi-qr.svg so the QR code matches: it must encode upiPayLink(),
 *   and test/monetize.test.ts fails until it does.
 */
export const AMAZON_TAG = (process.env.NEXT_PUBLIC_AMAZON_TAG || '').trim();

export const UPI_ID = 'sayantann11@okicici';
export const UPI_PAYEE_NAME = 'Sayantan Nandy';
/** Shown in the payer's UPI app as the payment note. */
export const UPI_NOTE = 'Support AirScope';

export const AMAZON_DISCLOSURE = 'As an Amazon Associate I earn from qualifying purchases.';

function withTag(url: URL): string {
  if (AMAZON_TAG) url.searchParams.set('tag', AMAZON_TAG);
  return url.toString();
}

/** Amazon India product page from an ASIN, tagged when a tag is set. */
export function amazonLink(asin: string): string {
  return withTag(new URL(`https://www.amazon.in/dp/${encodeURIComponent(asin)}`));
}

/** Amazon India search results for a query, tagged when a tag is set. */
export function amazonSearchUrl(query: string): string {
  const url = new URL('https://www.amazon.in/s');
  url.searchParams.set('k', query);
  return withTag(url);
}

/** True when the tip button should show. */
export function upiEnabled(): boolean {
  return UPI_ID.trim().length > 0;
}

/** UPI deep link (NPCI upi://pay format). Opens any UPI app with the payee filled in; the payer picks the amount. */
export function upiPayLink(): string {
  const params = [
    `pa=${encodeURIComponent(UPI_ID.trim()).replace('%40', '@')}`,
    `pn=${encodeURIComponent(UPI_PAYEE_NAME)}`,
    'cu=INR',
    `tn=${encodeURIComponent(UPI_NOTE)}`,
  ];
  return `upi://pay?${params.join('&')}`;
}
