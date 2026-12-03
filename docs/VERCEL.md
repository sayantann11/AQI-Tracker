# Deploying AirScope on Vercel

AirScope runs on Vercel as a normal Next.js app. City and locality pages are static (ISR) and refresh with live data every 15 minutes, so Google always gets a fast page with the real AQI number in the HTML. There is no sleeping server.

## One-time setup

1. Go to vercel.com, sign in with GitHub, click **Add New → Project** and import this repository. Framework preset: Next.js (auto-detected). No build settings to change.
2. Under **Settings → Environment Variables**, add (Production and Preview):
   - `DATA_GOV_IN_API_KEY`: your data.gov.in key (official CPCB feed)
   - `OPENAQ_API_KEY`: your OpenAQ key (backup feed)
   - `NEXT_PUBLIC_SITE_URL`: `https://airscope.online`
   - `NEXT_PUBLIC_AMAZON_TAG`: your Amazon Associates tracking id, once you have it
   - Optional: `NEXT_PUBLIC_GA_ID`, `NEXT_PUBLIC_CLARITY_ID`, `NEXT_PUBLIC_GSC_VERIFICATION`, `NEXT_PUBLIC_CONTACT_EMAIL`
   - Keep `NEXT_PUBLIC_ENABLE_ADS=false` until AdSense approves the site.
3. Deploy. Functions run in Mumbai (`bom1`, set in `vercel.json`), close to data.gov.in.
4. **Settings → Domains**: add `airscope.online` and `www.airscope.online`, then add the DNS records Vercel shows at your registrar. Set `www` to redirect to the bare domain.
5. In Google Search Console, add `https://airscope.online`, verify it, and submit `https://airscope.online/sitemap.xml`.

## Notes

- Vercel's free Hobby plan is meant for non-commercial use. Ads and affiliate links count as commercial, so move to the Pro plan once the site starts earning.
- After moving, you can delete the Render service and the `Keep alive` GitHub workflow is no longer needed (it does nothing unless the `SITE_URL` repository variable is set).
- Share cards are served from `/api/card?k=station|city|place&id=...` and are also used as the WhatsApp/Twitter link preview image for each page.
