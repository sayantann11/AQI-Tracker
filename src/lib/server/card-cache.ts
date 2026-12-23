/**
 * Cache headers for an ImageResponse. next/og keeps every image for a year under the lower-case name, and a
 * `Cache-Control` in any other spelling is added to that value instead of replacing it, so browsers would go on
 * showing an old AQI.
 */
export const cacheFor = (value: string) => ({ 'cache-control': value });
