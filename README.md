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

The custom domain has been configured through Cloudflare and Spaceship API automation:

- Cloudflare zone: active.
- Assigned nameservers: `archer.ns.cloudflare.com`, `sydney.ns.cloudflare.com`.
- Apex/www DNS: proxied Cloudflare A records.
- Worker routes: `pictureshow.online/*` and `www.pictureshow.online/*`.
- Latest Worker deploy: `39fabe13-44c2-42c8-8d15-05b9491b8cc6`.
- Production HTTPS: live on `https://pictureshow.online/` and `https://www.pictureshow.online/`.

Production acceptance is still `production_pending` for the optional payment/Turnstile secrets, D1 analytics binding, and search submission checks. The public dossier homepage and SEO files are live on the custom domain.

Use these scripts:

```bash
npm run check
npm run configure:cloudflare
npm run deploy:workers-dev
npm run deploy
```
