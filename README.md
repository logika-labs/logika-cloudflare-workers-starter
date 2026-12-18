# Cloudflare Workers starter

A Worker with Logika's enhancer (`logika-otel/edge`) wired in: `withLogika` sets it up on the isolate's first request and sends each request's spans through `ctx.waitUntil` after the response. The ledger, `logika.json`, declares one event, `order`, whose amount must be positive.

## Set it up

You need the `logika` CLI (`curl -fsSL https://logika.host/install.sh | sh`) and a Logika account. In a clone of this repository:

```sh
logika login      # pick or create a project: its id goes into logika.json, a token into .env
logika sync       # send the starter's ledger, so what the app sends is judged by it
logika api keys create '{"ledger": "starter", "env": "prod"}'   # its secret is the app's key
```

```sh
npm install
npx wrangler secret put OTEL_EXPORTER_OTLP_HEADERS    # paste authorization=Bearer%20ls_…
npm run deploy                                        # wrangler deploy, with the commit as LOGIKA_COMMIT
```

Locally: `npx wrangler dev --var "OTEL_EXPORTER_OTLP_HEADERS:authorization=Bearer%20ls_…"`.

## Try it

```sh
curl -X POST https://logika-starter.<your-subdomain>.workers.dev/orders -d '{"amount": 12.5}'   # an order
curl -X POST https://logika-starter.<your-subdomain>.workers.dev/orders -d '{"amount": -3}'     # an order the ledger refuses
```

Within five minutes the console shows the second as an issue, `order: amount must be > 0`, and `logika query` lists it for your coding agent. `logika init` adds the agent's hooks and skills when you build on the starter.

Guide: https://logika.host/docs/cloudflare-workers/
