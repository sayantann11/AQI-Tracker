import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { EmbedCard } from '@/components/EmbedCard';
import { embedTargetPath, EMBED_KINDS } from '@/lib/embed';
import { getSnapshotForTarget } from '@/lib/server/live';
import { getSiteUrl } from '@/lib/site';

/** Rendered per request from the newest copy of the feed, never an old saved page. */
export const dynamic = 'force-dynamic';
export const dynamicParams = true;
export function generateStaticParams() {
  return [];
}

export const metadata: Metadata = {
  title: 'AQI widget',
  robots: { index: false, follow: false },
};

export default async function EmbedPage({ params }: { params: { kind: string; id: string } }) {
  const { kind, id } = params;
  if (!(EMBED_KINDS as readonly string[]).includes(kind)) notFound();
  const path = embedTargetPath(kind, id);
  if (!path) notFound();

  const s = await getSnapshotForTarget(kind, id);
  const initial = s
    ? {
        name: s.name,
        aqi: s.aqi,
        label: s.category.label,
        color: s.category.color,
        pm25: s.pm25,
        isEstimate: s.isEstimate,
        updated: s.updated,
        fetchedAt: s.fetchedAt,
      }
    : null;

  return (
    <>
      <style>{'html,body{background:transparent !important;margin:0}'}</style>
      <EmbedCard kind={kind} id={id} href={`${getSiteUrl()}${path}`} initial={initial} />
    </>
  );
}
