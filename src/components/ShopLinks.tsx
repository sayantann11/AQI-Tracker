import { AMAZON_DISCLOSURE, PURIFIER_LINKS, amazonSearchUrl } from '@/lib/affiliate';

/** Affiliate search links with the required disclosure. Server component, no tracking script. */
export function ShopLinks({ title = 'Purifiers and masks on Amazon.in' }: { title?: string }) {
  return (
    <section className="rounded-xl border border-white/10 bg-[#0e141f] p-5 space-y-3" aria-label={title}>
      <h2 className="text-base font-bold text-white">{title}</h2>
      <p className="text-xs text-gray-400">{AMAZON_DISCLOSURE} These links open Amazon.in search results; we do not set or show prices.</p>
      <ul className="grid gap-2 sm:grid-cols-2">
        {PURIFIER_LINKS.map((l) => (
          <li key={l.query} className="rounded-lg border border-white/10 p-3">
            <a
              href={amazonSearchUrl(l.query)}
              target="_blank"
              rel="sponsored nofollow noopener"
              className="text-sm font-semibold text-emerald-400 hover:underline"
            >
              {l.label}
            </a>
            <p className="text-xs text-gray-400 mt-1">{l.note}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
