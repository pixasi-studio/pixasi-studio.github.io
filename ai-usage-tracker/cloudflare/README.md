# AI Usage Tracker 3.0 — iPhone-first cloud monitor

This version uses official-source-only reporting. It deliberately does **not** invent personal quota percentages or reset timestamps.

## Current provider availability

- **Antigravity:** Google documents personal quota inspection through the signed-in Antigravity app/CLI (including `agy usage --json`). No supported public API for third-party cloud polling of that personal subscription quota is documented.
- **Gemini Apps subscription:** Google exposes usage limits in Gemini app settings and notifications. No supported public API for reading an individual's remaining subscription quota is documented.

Official references:
- https://antigravity.google/docs/cli/commands/usage/
- https://support.google.com/gemini/answer/16275805

Therefore both providers are explicitly labelled **unavailable** in this iPhone-only cloud build until Google offers a supported official data interface. The Worker never reads private account pages, scrapes logged-in sessions, or estimates quota values.

## Deploy

From this directory:

```bash
bash setup.sh
```

This requires a one-time Cloudflare account sign-in and deploy authorization. It deploys the Worker and prints a `workers.dev` URL. No Mac, Tailscale, D1 database, Google credential, or app-specific token is required.

After deployment, set the printed Worker URL in `../index.html` as `API_BASE` (replace the placeholder), then commit the dashboard update to GitHub Pages.

## Refresh behaviour

- Worker Cron is configured for every five minutes.
- The iPhone dashboard checks the Worker every five minutes while open and immediately when reopened/foregrounded.
- iOS may suspend web-app JavaScript while the app is closed or in the background. The page cannot guarantee a background fetch or push notification by itself.
- A successful cloud check confirms service reachability, **not** provider quota availability.

## API

- GET /api/health
- GET /api/usage

The API returns provider status, checked timestamp, reason for unavailability, and official documentation links. Quota and reset fields remain null.
