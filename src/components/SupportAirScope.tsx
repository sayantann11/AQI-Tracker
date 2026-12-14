import { Heart } from 'lucide-react';
import { UPI_ID, UPI_PAYEE_NAME, upiEnabled, upiPayLink } from '@/config/monetization';

/**
 * "Support AirScope" tip box. Phones get a button that opens any UPI app (GPay, PhonePe, Paytm, BHIM) with the
 * payee filled in; desktops see a QR code to scan. Renders nothing while UPI_ID is empty.
 * No script, so it works in both server and client components.
 */
export function SupportAirScope({ compact = false }: { compact?: boolean }) {
  if (!upiEnabled()) return null;
  const link = upiPayLink();

  return (
    <section
      aria-label="Support AirScope"
      className={`rounded-xl border border-emerald-500/20 bg-emerald-500/5 ${compact ? 'p-4' : 'p-5'} flex flex-col sm:flex-row gap-4 items-start sm:items-center`}
    >
      <div className="flex-1 space-y-2">
        <h2 className="text-sm font-bold text-white flex items-center gap-1.5">
          <Heart className="w-4 h-4 text-emerald-400" aria-hidden="true" />
          Support AirScope
        </h2>
        <p className="text-xs text-gray-300 leading-relaxed">
          AirScope is free, with no sign-up and no paywall. If it helps you plan your day, a small UPI tip keeps the
          servers and data feeds running.
        </p>
        <a
          href={link}
          className="inline-flex sm:hidden items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black text-sm font-semibold"
        >
          Tip with UPI
        </a>
        <p className="text-[11px] text-gray-400">
          UPI ID: <span className="font-mono text-gray-200 select-all">{UPI_ID}</span> ({UPI_PAYEE_NAME})
        </p>
      </div>
      <div className="hidden sm:flex flex-col items-center gap-1 shrink-0">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/upi-qr.svg"
          alt={`UPI QR code to pay ${UPI_PAYEE_NAME}`}
          width={compact ? 104 : 128}
          height={compact ? 104 : 128}
          className="rounded-md bg-white p-1"
          loading="lazy"
        />
        <span className="text-[10px] text-gray-400">Scan with any UPI app</span>
      </div>
    </section>
  );
}
