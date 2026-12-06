'use client';

import React, { useEffect, useState } from 'react';
import type { AQISnapshot } from '@/lib/server/live';
import { LiveAQIPanel } from './LiveAQIPanel';

interface Props {
  cardQuery: string;
  pageUrl: string;
  title?: string;
}

/** Loads the live snapshot in the browser when the server-rendered page had no data (e.g. upstream down at build time). */
export function LiveAQIClient({ cardQuery, pageUrl, title }: Props) {
  const [snapshot, setSnapshot] = useState<AQISnapshot | null>(null);
  useEffect(() => {
    let cancelled = false;
    fetch(`/api/snapshot?${cardQuery}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        if (!cancelled && j?.snapshot) setSnapshot(j.snapshot);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [cardQuery]);
  if (!snapshot) return null;
  return <LiveAQIPanel snapshot={snapshot} cardQuery={cardQuery} pageUrl={pageUrl} title={title} />;
}
