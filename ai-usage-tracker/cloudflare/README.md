# AI Usage Tracker 2.0 — Cloudflare backend

This Worker stores verified snapshots sent by the Mac Antigravity CLI collector. It does not call a private Google quota endpoint and does not fabricate usage while the Mac is off.

## Endpoints

- GET /api/health — public service health.
- POST /api/ingest — Mac collector only; requires INGEST_TOKEN.
- GET /api/usage — iPhone dashboard; requires READ_TOKEN. Returns the latest verified snapshot and freshness.
- GET /api/history?limit=100 — authenticated snapshot history.
- Cron runs every 15 minutes for retention maintenance only; it does not query Antigravity.

A reading is labelled live for 150 seconds after the Mac collector posts it. Older readings are labelled stale. Reset countdowns use the exact reset_time supplied by agy usage --json.

## Setup

From this directory, run:

    bash setup.sh

The script installs Wrangler locally, signs in to Cloudflare, creates the D1 database, applies migrations, generates independent ingest/read secrets, and deploys the Worker. Private values are saved to .cloud-secrets, which is gitignored.

After deployment, configure the Mac agent with the Worker URL and ingest token, then configure the iPhone dashboard with the Worker URL and read token.

## Security

Keep .cloud-secrets private. Never commit it, paste it into chat, or expose it in screenshots. Rotate secrets with Wrangler if they are exposed.
