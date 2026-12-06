# Google Search Console setup

1. Go to https://search.google.com/search-console and add a **URL-prefix** property for your final domain (for example `https://airscope.online`).
2. Choose the **HTML tag** verification method and copy only the value of the `content` attribute.
3. In Vercel: Project, Settings, Environment Variables, add `NEXT_PUBLIC_GSC_VERIFICATION` with that value (Production), then redeploy. The site adds the tag to every page automatically.
4. Back in Search Console press **Verify**.
5. Open **Sitemaps** and submit `sitemap.xml`.
6. Use **URL inspection** on the home page and a few locality pages, then press **Request indexing**.

Also set `NEXT_PUBLIC_SITE_URL` to the final domain so canonical links, the sitemap and share cards use it.

Locality pages are generated on the first visit and refreshed every 5 minutes, so they always carry live numbers for Google.
