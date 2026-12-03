import React from 'react';
import { getSnapshotForTarget } from '@/lib/server/live';
import { shareQuery, type ShareTarget } from '@/lib/places';
import { getSiteUrl } from '@/lib/site';
import { LiveAQIPanel } from './LiveAQIPanel';
import { LiveStationAQI } from '../LiveStationAQI';

interface Props {
  target: ShareTarget;
  /** Path of the current page, e.g. /delhi/ito */
  pagePath: string;
  title?: string;
  /** Props for the old client-side card, used only if live data is unavailable at render time */
  fallback?: { stationId?: string; city?: string };
}

/** Server-rendered live AQI with viral widgets; falls back to the client-side card if upstream is down. */
export async function LiveAQISection({ target, pagePath, title, fallback }: Props) {
  const snapshot = await getSnapshotForTarget(target.kind, target.id);
  if (!snapshot) {
    return fallback ? <LiveStationAQI stationId={fallback.stationId} city={fallback.city} title={title} /> : null;
  }
  return (
    <LiveAQIPanel snapshot={snapshot} cardQuery={shareQuery(target)} pageUrl={`${getSiteUrl()}${pagePath}`} title={title} />
  );
}
