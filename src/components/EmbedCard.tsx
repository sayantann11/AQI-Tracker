'use client';

import React, { useEffect, useState } from 'react';
import { isCopyOld } from '@/lib/aqi/freshness';

export interface EmbedData {
  name: string;
  aqi: number;
  label: string;
  color: string;
  pm25: number | null;
  isEstimate: boolean;
  updated: string;
  /** When the feed was read */
  fetchedAt: string;
}

interface Props {
  kind: string;
  id: string;
  href: string;
  initial: EmbedData | null;
}

/** Compact AQI card shown inside a partner's iframe. Theme comes from the URL hash (#light / #dark). */
export function EmbedCard({ kind, id, href, initial }: Props) {
  const [data, setData] = useState<EmbedData | null>(initial);
  const [light, setLight] = useState(false);

  useEffect(() => {
    const apply = () => setLight(window.location.hash.toLowerCase().includes('light'));
    apply();
    window.addEventListener('hashchange', apply);
    return () => window.removeEventListener('hashchange', apply);
  }, []);

  useEffect(() => {
    if (initial && !isCopyOld(initial.fetchedAt)) return;
    let cancelled = false;
    fetch(`/api/snapshot?k=${kind}&id=${encodeURIComponent(id)}&t=${Math.floor(Date.now() / 300000)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        const s = j?.snapshot;
        if (cancelled || !s) return;
        setData({
          name: s.name,
          aqi: s.aqi,
          label: s.category.label,
          color: s.category.color,
          pm25: s.pm25,
          isEstimate: s.isEstimate,
          updated: s.updated,
          fetchedAt: s.fetchedAt,
        });
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [kind, id, initial]);

  const bg = light ? '#ffffff' : '#0d1218';
  const fg = light ? '#0f172a' : '#f1f5f9';
  const muted = light ? '#64748b' : '#94a3b8';
  const border = light ? '#e2e8f0' : 'rgba(255,255,255,0.12)';

  const when = data
    ? new Date(data.updated).toLocaleString('en-IN', {
        day: 'numeric',
        month: 'short',
        hour: 'numeric',
        minute: '2-digit',
        timeZone: 'Asia/Kolkata',
      })
    : '';

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener"
      style={{
        display: 'block',
        boxSizing: 'border-box',
        height: '100vh',
        minHeight: 120,
        padding: 14,
        background: bg,
        color: fg,
        border: `1px solid ${border}`,
        borderRadius: 14,
        textDecoration: 'none',
        fontFamily: 'system-ui, -apple-system, Segoe UI, Roboto, sans-serif',
      }}
    >
      {data ? (
        <>
          <div style={{ fontSize: 13, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {data.name} AQI
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 8 }}>
            <div style={{ fontSize: 44, fontWeight: 800, lineHeight: 1, color: data.color }}>{data.aqi}</div>
            <div>
              <div
                style={{
                  display: 'inline-block',
                  padding: '2px 10px',
                  borderRadius: 999,
                  fontSize: 12,
                  fontWeight: 700,
                  color: '#fff',
                  background: data.color,
                }}
              >
                {data.label}
              </div>
              {data.pm25 !== null && (
                <div style={{ fontSize: 12, color: muted, marginTop: 4 }}>PM2.5 {Math.round(data.pm25)} µg/m³</div>
              )}
            </div>
          </div>
          <div style={{ fontSize: 11, color: muted, marginTop: 10 }}>
            {data.isEstimate ? 'Estimated from nearby stations' : 'Official station reading'} · {when} IST
          </div>
        </>
      ) : (
        <div style={{ fontSize: 13, color: muted }}>Loading air quality…</div>
      )}
      <div style={{ fontSize: 11, color: muted, marginTop: 6 }}>Source: CPCB · AirScope India</div>
    </a>
  );
}
