#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
command -v node >/dev/null || { echo "Node.js is required. Install Node.js, then rerun."; exit 1; }
command -v python3 >/dev/null || { echo "python3 is required."; exit 1; }
WRANGLER=(npx --yes wrangler@latest)
echo "== AI Usage Tracker 2.0 / Cloudflare setup =="
"${WRANGLER[@]}" --version
"${WRANGLER[@]}" login
if grep -q 'REPLACE_WITH_D1_DATABASE_ID' wrangler.jsonc; then
  echo "Creating Cloudflare D1 database..."
  set +e
  OUT="$("${WRANGLER[@]}" d1 create ai-usage-tracker --location apac --config wrangler.create.jsonc 2>&1)"
  RC=$?
  set -e
  printf '%s\n' "$OUT"
  DB_ID="$(printf '%s' "$OUT" | sed -nE 's/.*"database_id"[[:space:]]*:[[:space:]]*"([^"]+)".*/\1/p' | head -n1)"
  if [[ -z "$DB_ID" ]]; then
    echo "Could not read a new database ID (exit $RC). If the database already exists, run:"
    echo "  ${WRANGLER[*]} d1 list"
    echo "Then replace REPLACE_WITH_D1_DATABASE_ID in wrangler.jsonc with its ID and rerun this script."
    exit 1
  fi
  python3 - "$DB_ID" <<'PY'
import sys
p="wrangler.jsonc"
s=open(p).read().replace("REPLACE_WITH_D1_DATABASE_ID",sys.argv[1])
open(p,"w").write(s)
PY
fi
if grep -q 'REPLACE_WITH_D1_DATABASE_ID' wrangler.jsonc; then echo "Set database_id in wrangler.jsonc first."; exit 1; fi
"${WRANGLER[@]}" d1 migrations apply ai-usage-tracker --remote
INGEST="$(python3 -c 'import secrets; print(secrets.token_urlsafe(36))')"
READ="$(python3 -c 'import secrets; print(secrets.token_urlsafe(36))')"
printf '%s' "$INGEST" | "${WRANGLER[@]}" secret put INGEST_TOKEN
printf '%s' "$READ" | "${WRANGLER[@]}" secret put READ_TOKEN
DEPLOY_OUT="$("${WRANGLER[@]}" deploy 2>&1)"
printf '%s\n' "$DEPLOY_OUT"
WORKER_URL="$(printf '%s\n' "$DEPLOY_OUT" | grep -Eo 'https://[a-zA-Z0-9.-]+\.workers\.dev' | head -n1 || true)"
if [[ -z "$WORKER_URL" ]]; then
  echo "Could not detect the workers.dev URL. Copy the URL from the deploy output."
  WORKER_URL="PASTE_YOUR_WORKERS_DEV_URL_HERE"
fi
cat > .cloud-secrets <<EOF
WORKER_URL=$WORKER_URL
INGEST_TOKEN=$INGEST
READ_TOKEN=$READ
EOF
chmod 600 .cloud-secrets
echo
echo "Cloudflare backend deployed."
echo "Private values saved in: $(pwd)/.cloud-secrets"
echo "Do not share or commit that file."
echo "Next: install the updated Mac agent and enter WORKER_URL + INGEST_TOKEN."
echo "Then open the iPhone dashboard Setup and enter WORKER_URL + READ_TOKEN."
