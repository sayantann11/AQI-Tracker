'use client';

import React, { useEffect, useState } from 'react';
import type { AQISnapshot } from '@/lib/server/live';
import { LiveAQIPanel } from './LiveAQIPanel';
import { isSnapshotStale } from '@/lib/aqi/freshness';

interface Props {
  initial: AQISnapshot;
  cardQuery: string;
  pageUrl: string;
  title?: string;
}

/**
 * Shows the server-rendered snapshot right away, then checks its age in the browser.
 * A cached page can be many hours old for the first visitor after a quiet spell
 * (the CDN serves the old copy while it rebuilds), so in that case we load the live reading.
 */
export function LiveAQIFresh({ initial, cardQuery, pageUrl, title }: Props) {
  const [snapshot, setSnapshot] = useState(initial);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (!isSnapshotStale(initial.updated)) return;
    let cancelled = false;
    setRefreshing(true);
    // The 10-minute bucket keeps the CDN useful while never reusing an hours-old response
    const bucket = Math.floor(Date.now() / 600000);
    fetch(`/api/snapshot?${cardQuery}&t=${bucket}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        const next: AQISnapshot | undefined = j?.snapshot;
        if (!cancelled && next && Date.parse(next.updated) > Date.parse(initial.updated)) setSnapshot(next);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setRefreshing(false);
      });
    return () => {
      cancelled = true;
    };
  }, [initial, cardQuery]);

  return (
    <div aria-busy={refreshing}>
      {refreshing && (
        <p className="mb-2 text-[11px] font-mono text-amber-300" role="status">
          Loading the latest reading…
        </p>
      )}
      {!refreshing && isSnapshotStale(snapshot.updated) && (
        <p className="mb-2 text-[11px] font-mono text-amber-300" role="status">
          The official feed has not updated this reading for over 2 hours. The station may be offline.
        </p>
      )}
      <LiveAQIPanel snapshot={snapshot} cardQuery={cardQuery} pageUrl={pageUrl} title={title} />
    </div>
  );
}
