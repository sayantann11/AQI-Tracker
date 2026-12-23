import NextLink from 'next/link';
import type { ComponentProps } from 'react';

/**
 * Next.js loads every linked page that scrolls into view, which came to 40 to 55 server calls for one visit here.
 * Each counts towards the hosting limits, so pages load when they are opened. Use this instead of next/link.
 */
export default function Link(props: ComponentProps<typeof NextLink>) {
  return <NextLink prefetch={false} {...props} />;
}
