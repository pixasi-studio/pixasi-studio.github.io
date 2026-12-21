# AI Usage Tracker 3.0 — Cloudflare API

Cloudflare hosts the dashboard API and stores the latest authenticated collector snapshots in D1. The Google Cloud VM runs the Antigravity CLI collector.

## Deploy

From this directory:

```bash
bash setup.sh
```

The script:
1. Authorizes Wrangler with your Cloudflare account.
2. Creates a D1 database (or asks you to use its existing ID).
3. Applies the SQL migrations.
4. Generates a private ingest token and stores it as a Worker secret.
5. Deploys the Worker and prints its `workers.dev` URL.

The local `.cloud-ingest-token` and `.cloud-read-token` files are ignored by Git. Keep both private. The ingest token is placed in Google Secret Manager for the collector VM. The read token is entered directly into the iPhone dashboard and stored in that device browser only.

After deployment, update `API_BASE` in `../index.html` to the Worker URL and commit the dashboard change to GitHub Pages.

## API

- `GET /api/health` — service health.
- `GET /api/usage` — latest snapshot, collector capture timestamp, age and stale status; requires the dashboard read token.
- `GET /api/history` — last 100 snapshots; requires the dashboard read token.
- `POST /api/ingest` — authenticated snapshot upload; requires `Authorization: Bearer <INGEST_TOKEN>`.

The Worker rejects unauthenticated uploads and unauthenticated reads, as well as malformed or implausibly old capture timestamps. Quota bucket percentages and reset timestamps are stored from the CLI payload; the Worker does not calculate or invent them.

## Refresh and freshness

The dashboard requests data every five minutes while open. The Cloudflare Cron schedule is a service heartbeat, not the quota collector. The Google Cloud VM systemd timer performs the actual CLI collection every five minutes. Snapshots older than ten minutes are labelled stale.

iOS may suspend web-app JavaScript in the background; reopening the Home Screen app triggers a new API read.
