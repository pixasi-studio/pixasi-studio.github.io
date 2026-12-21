#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
command -v node >/dev/null || { echo "Install Node.js first."; exit 1; }
echo "== AI Usage Tracker 3.0 / Cloudflare =="
npx --yes wrangler@latest --version
npx --yes wrangler@latest login
npx --yes wrangler@latest deploy
echo
echo "Copy the workers.dev URL printed above."
echo "The Worker exposes public, non-personal provider availability only."
echo "No Google passwords, OAuth tokens, Mac agent, D1 database, or API secrets are required."
echo "Next, set that Worker URL as API_BASE in ../index.html and commit the change."
