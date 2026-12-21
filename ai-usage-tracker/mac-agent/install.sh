#!/bin/bash
set -euo pipefail

HERE="$(cd "$(dirname "$0")" && pwd)"
AGY_PATH="$(command -v agy || true)"
if [[ -z "$AGY_PATH" && -x "$HOME/.local/bin/agy" ]]; then AGY_PATH="$HOME/.local/bin/agy"; fi
if [[ -z "$AGY_PATH" ]]; then
  echo "ERROR: agy was not found. Open Terminal and run: agy --version"
  exit 1
fi
PYTHON_PATH="$(command -v python3 || true)"
if [[ -z "$PYTHON_PATH" ]]; then echo "ERROR: python3 is required."; exit 1; fi

APP="$HOME/Library/Application Support/AIUsageTracker"
AGENT="$HOME/Library/LaunchAgents"
LABEL="com.pixasi.ai-usage-tracker"
mkdir -p "$APP" "$AGENT"
chmod 700 "$APP"
cp "$HERE/usage_server.py" "$APP/usage_server.py"
TOKEN="$("$PYTHON_PATH" -c 'import secrets; print(secrets.token_urlsafe(32))')"
echo
read -r -p "Cloudflare Worker URL (leave blank for local-only mode): " CLOUD_URL
CLOUD_URL="$(printf '%s' "$CLOUD_URL" | sed 's:/*$::')"
CLOUD_TOKEN=""
if [[ -n "$CLOUD_URL" ]]; then
  read -r -s -p "Cloudflare INGEST_TOKEN: " CLOUD_TOKEN
  echo
fi
"$PYTHON_PATH" - "$APP/config.json" "$AGY_PATH" "$TOKEN" "$CLOUD_URL" "$CLOUD_TOKEN" <<'PY'
import json,sys
with open(sys.argv[1],"w") as f:
    json.dump({"agy_path":sys.argv[2],"token":sys.argv[3],"cloud_url":sys.argv[4],"cloud_token":sys.argv[5]},f)
PY
chmod 600 "$APP/config.json"

cat > "$AGENT/$LABEL.plist" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
<key>Label</key><string>$LABEL</string>
<key>ProgramArguments</key><array><string>$PYTHON_PATH</string><string>$APP/usage_server.py</string></array>
<key>RunAtLoad</key><true/>
<key>KeepAlive</key><true/>
<key>StandardOutPath</key><string>$APP/server.log</string>
<key>StandardErrorPath</key><string>$APP/server-error.log</string>
</dict></plist>
PLIST

launchctl bootout "gui/$(id -u)" "$AGENT/$LABEL.plist" >/dev/null 2>&1 || true
launchctl bootstrap "gui/$(id -u)" "$AGENT/$LABEL.plist"
launchctl kickstart -k "gui/$(id -u)/$LABEL"
sleep 2

echo
echo "AI Usage Tracker Mac agent installed."
echo "Local health check:"
curl -fsS http://127.0.0.1:8765/health || true
echo
echo "DASHBOARD TOKEN (copy it; it is also stored in your Mac user account):"
echo "$TOKEN"
echo
if [[ -n "$CLOUD_URL" && -n "$CLOUD_TOKEN" ]]; then
  echo "Cloudflare snapshot publishing is enabled."
  echo "Tailscale is not required for the iPhone cloud dashboard."
  echo "Keep this Mac awake and online to publish fresh quota readings every 60 seconds."
else
  echo "NEXT: install/open Tailscale on this Mac and your iPhone, sign both into the same account."
  echo "Then run: tailscale serve --bg http://127.0.0.1:8765"
  echo "Then run: tailscale serve status and use its https://...ts.net address in the iPhone dashboard."
  echo "The service only listens on 127.0.0.1; Tailscale Serve exposes it only inside your private tailnet."
fi
echo "Cloudflare snapshot publishing is enabled when a Worker URL and INGEST_TOKEN were provided."
