# Picture Show

Picture Show is an unofficial fan-made Dune interactive field dossier for `pictureshow.online`.

It includes:

- A seven-question faction quiz for Fremen, Atreides, Harkonnen, Bene Gesserit, Imperial House, and Spacing Guild.
- A six-card field atlas for Arrakis, Caladan, Giedi Prime, Imperial House, Bene Gesserit, and Fremen.
- Local discussion prompts for Paul, spice ownership, Bene Gesserit influence, and Arrakis identity.
- A PayPal/Cloudflare Worker checkout boundary for optional original export templates.

Important boundary: this project is unofficial and does not claim affiliation, endorsement, or authorization from Dune rights holders, studios, publishers, cast, or official projects.

## Local Preview

```bash
python3 -m http.server 8799
```

Open `http://127.0.0.1:8799/`.

## Cloudflare Worker

The Worker exposes:

- `/api/runtime`
- `/api/checkout`
- `/api/analytics`

Required production secrets:

- `PAYPAL_CLIENT_ID`
- `PAYPAL_CLIENT_SECRET`
- `PAYPAL_ENV`
- `TURNSTILE_SECRET_KEY`

Optional durable analytics binding:

- `ANALYTICS_DB`

## Deployment Status

Workers.dev preview is published at `https://pictureshow-online.yangdengkui01.workers.dev`.

The custom domain is not production-complete yet. Wrangler route deployment for `pictureshow.online` is blocked because the Cloudflare account does not currently contain the `pictureshow.online` zone. Public DNS still points to Spaceship nameservers and the apex HTTP path serves a registrar parking page.

Use these scripts:

```bash
npm run check
npm run deploy:workers-dev
npm run deploy
```

`npm run deploy` should be rerun after the domain is added to Cloudflare or DNS is moved to the target Cloudflare zone.
