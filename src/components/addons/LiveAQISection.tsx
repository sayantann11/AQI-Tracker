import React from 'react';
import { getSnapshotForTarget } from '@/lib/server/live';
import { shareQuery, type ShareTarget } from '@/lib/places';
import { getSiteUrl } from '@/lib/site';
import { LiveAQIPanel } from './LiveAQIPanel';
import { LiveAQIClient } from './LiveAQIClient';

interface Props {
  target: ShareTarget;
  /** Path of the current page, e.g. /delhi/ito */
  pagePath: string;
  title?: string;
  /** Unused: the browser now loads the snapshot if the server had none */
  fallback?: { stationId?: string; city?: string };
}

/** Server-rendered live AQI with viral widgets; falls back to the client-side card if upstream is down. */
export async function LiveAQISection({ target, pagePath, title }: Props) {
  const snapshot = await getSnapshotForTarget(target.kind, target.id);
  if (!snapshot) {
    return <LiveAQIClient cardQuery={shareQuery(target)} pageUrl={`${getSiteUrl()}${pagePath}`} title={title} />;
  }
  return (
    <LiveAQIPanel snapshot={snapshot} cardQuery={shareQuery(target)} pageUrl={`${getSiteUrl()}${pagePath}`} title={title} />
  );
}
