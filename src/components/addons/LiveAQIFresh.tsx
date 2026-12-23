'use client';

import React, { useEffect, useState } from 'react';
import type { AQISnapshot } from '@/lib/server/live';
import { LiveAQIPanel } from './LiveAQIPanel';
import { isCopyOld, isSnapshotStale } from '@/lib/aqi/freshness';

interface Props {
  initial: AQISnapshot;
  cardQuery: string;
  pageUrl: string;
  title?: string;
}

/**
 * Shows the server's snapshot right away, then checks its age in the browser. The page opens with the last copy
 * of the feed so that nobody waits for CPCB; when that copy is old, the newest reading replaces it here.
 */
export function LiveAQIFresh({ initial, cardQuery, pageUrl, title }: Props) {
  const [snapshot, setSnapshot] = useState(initial);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    const stale = isSnapshotStale(initial.updated);
    if (!stale && !isCopyOld(initial.fetchedAt)) return;
    let cancelled = false;
    if (stale) setRefreshing(true); // a reading that is still current is replaced without a notice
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
