# Website Changelog

## 2026-07-05

- Built the first Picture Show traffic-keyword homepage for `pictureshow.online`.
- Implemented a pure HTML/CSS/JS Imperial Field Dossier experience with faction quiz, atlas cards, local debate prompts, PayPal checkout boundary, Cloudflare Worker runtime endpoints, `robots.txt`, `sitemap.xml`, and `llms.txt`.
- Generated an original dossier-map hero image and compressed the published JPEG asset to about 400 KB.
- Verified local desktop and mobile browser flows, quiz result card, debate local vote, payment configuration-missing state, local HTTP routes, SEO/GEO markers, and Worker API behavior.
- Published a Cloudflare workers.dev build at `https://pictureshow-online.yangdengkui01.workers.dev` and fixed the live root-path asset loop by serving `/` from the static asset binding instead of `/index.html`.
- Re-ran live checks for workers.dev homepage, hero asset, `robots.txt`, `sitemap.xml`, `llms.txt`, `/api/runtime`, and `/api/checkout`; checkout correctly returns 503 until PayPal and Turnstile secrets are configured.
- Attempted the formal `pictureshow.online` route deploy with Wrangler; Cloudflare returned API code 10083 because the zone is not present in the current account. Public DNS still resolves to Spaceship nameservers, HTTP serves a Spaceship parking page, HTTPS fails, and `www` has no A record.
- Status after release attempt: `workers_dev_published`; custom-domain production remains `production_blocked` until the Cloudflare zone/DNS/HTTPS path, PayPal secrets, Turnstile, D1, and search submissions are configured and live verified.
