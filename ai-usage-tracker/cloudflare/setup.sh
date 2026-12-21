#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
command -v node >/dev/null || { echo "Install Node.js first."; exit 1; }
command -v openssl >/dev/null || { echo "OpenSSL is required."; exit 1; }
echo "== AI Usage Tracker 3.0 / Cloudflare API =="
npx --yes wrangler@latest login
echo
echo "Create the D1 database. If it already exists, use its existing database ID."
if ! npx --yes wrangler@latest d1 create ai-usage-tracker; then\n  echo "D1 creation did not complete. If the database already exists, continue with its existing ID."\nfi\necho
read -r -p "Paste the D1 database ID: " DB_ID
if [[ -z "$DB_ID" ]]; then echo "A D1 database ID is required."; exit 1; fi
python3 - "$DB_ID" <<'PY'
from pathlib import Path
import sys
p=Path("wrangler.jsonc")
s=p.read_text()
s=s.replace("REPLACE_WITH_D1_DATABASE_ID",sys.argv[1])
p.write_text(s)
PY
npx --yes wrangler@latest d1 migrations apply ai-usage-tracker --remote
if [[ ! -f .cloud-ingest-token ]]; then openssl rand -hex 32 > .cloud-ingest-token; chmod 600 .cloud-ingest-token; fi
npx --yes wrangler@latest secret put INGEST_TOKEN < .cloud-ingest-token
if [[ ! -f .cloud-read-token ]]; then openssl rand -hex 32 > .cloud-read-token; chmod 600 .cloud-read-token; fi
npx --yes wrangler@latest secret put READ_TOKEN < .cloud-read-token
npx --yes wrangler@latest deploy
echo
echo "Cloudflare Worker deployed. Save its workers.dev URL."
echo "Private ingest token saved locally in: $(pwd)/.cloud-ingest-token"
echo "Next: store that token in Google Secret Manager and configure the GCP collector."
