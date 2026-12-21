# AI Usage Tracker 3.0 — Google Cloud collector

This deployment removes the Mac as a runtime dependency. A small Compute Engine VM runs the official Antigravity CLI and uploads its JSON quota snapshot to the Cloudflare Worker. The iPhone dashboard reads the latest snapshot.

## Important accuracy and security notes

- The collector runs the documented `agy usage --json` command. It does not scrape account pages or call undocumented quota endpoints.
- Google documents Linux CLI installation and a headless `export DBUS_SESSION_BUS_ADDRESS="unix:path=/run/user/$(id -u)/bus"\neval "$(gnome-keyring-daemon --start --components=secrets)"\nagy login --no-browser` flow. Authentication is completed directly on the VM using the one-time URL/code flow. Never paste Google authorization codes or credentials into ChatGPT.
- Google documents Linux Secret Service/dbus as a supported credential store. The VM setup installs dbus and gnome-keyring; verify `agy login --status` and a manual collector run before enabling the timer. Do not enable unattended collection if the CLI cannot read its saved credentials in the service context.
- The CLI payload's `reset_time` values are preserved. `captured_at` is when this collector observed the response; it is not represented as a Google-issued source timestamp.
- Gemini Apps subscription quota is not included. This collector reports Antigravity CLI quota only.
- Compute Engine runs continuously and can incur charges. Have the Google Cloud account owner review billing, budget alerts, and permissions before creating the VM. If the account requires adult supervision, the account owner must perform these steps.

## Architecture

`Google Compute Engine VM → agy usage --json → HTTPS POST /api/ingest → Cloudflare Worker + D1 → iPhone dashboard`

Cloud Scheduler is not needed for the VM timer. The systemd timer runs every five minutes. The VM is persistent so the CLI sign-in state can remain on its disk.

## Prerequisites

1. A Google Cloud project with billing enabled by its account owner.
2. A Cloudflare account and the Worker deployed with a D1 database.
3. The Cloudflare Worker URL and its ingest token.
4. Google Cloud CLI (`gcloud`) in Cloud Shell.

## Deployment outline

All initial setup can be done from Google Cloud Shell in a browser; the Mac is not needed.

### A. Deploy Cloudflare API from Cloud Shell

```bash
git clone https://github.com/pixasi-studio/pixasi-studio.github.io.git
cd pixasi-studio.github.io/ai-usage-tracker/cloudflare
bash setup.sh
```

The script authorizes Wrangler, creates D1, applies migrations, generates private ingest and read tokens, and deploys the Worker. Keep the printed `workers.dev` URL and both private token files (`.cloud-ingest-token` and `.cloud-read-token`) in this Cloud Shell session. Enter the read token into the dashboard’s Private cloud connection field on your iPhone; never send either token in chat.

### B. Provision Google Cloud VM

From the same Cloud Shell session:

```bash
cd ../cloud-gcp
export PROJECT_ID="YOUR_GOOGLE_CLOUD_PROJECT_ID"
export WORKER_URL="https://YOUR-WORKER.workers.dev"
export TOKEN_FILE="$(cd ../cloudflare && pwd)/.cloud-ingest-token"
export REGION="me-central1"
export ZONE="me-central1-a"
bash deploy-vm.sh
```

The script enables the required Google Cloud APIs, creates a dedicated VM service account, stores the ingest token in Secret Manager, grants that identity access to that one secret, and provisions a persistent Compute Engine VM. The VM startup script retrieves the token using its service identity and writes a root-only environment file. The token itself is not placed in VM metadata.

This VM is a continuously running resource and can incur charges. Have the Google Cloud billing account owner review pricing, budgets, and permissions before provisioning. Do not proceed without the account owner's approval.

### C. Authenticate once on the VM

Use the Google Cloud Console SSH-in-browser to connect to the VM. Then:

```bash
sudo -iu agycollector
agy login --no-browser
```

Open the printed sign-in URL in your own browser, complete Google sign-in, and enter the one-time authorization code in the VM terminal. Keep the code private. Verify:

```bash
agy login --status
agy usage --json
```

The CLI must be able to access its saved Linux credential store after the SSH session ends and from the systemd service context. Verify that before enabling unattended collection. If the keyring is locked or unavailable, stop here and do not copy credentials out of the VM.

### D. Enable and test the collector

After the secret-backed environment file exists and is locked down:

```bash
sudo systemctl start ai-usage-collector.service
sudo systemctl status ai-usage-collector.service --no-pager
sudo systemctl enable --now ai-usage-collector.timer
systemctl list-timers ai-usage-collector.timer
```

Check Worker health and the dashboard. Replace the `API_BASE` placeholder in `ai-usage-tracker/index.html` with the Worker URL and publish that dashboard update. Open the iPhone dashboard, paste the contents of `.cloud-read-token` into **Private cloud connection**, and save. A first snapshot should show its collector observation timestamp and the original reset times returned by the CLI.

## Limitations

- Five-minute collection depends on the VM being running, the CLI remaining authenticated, and network availability.
- A collector observation timestamp is not a provider-issued timestamp. The dashboard must label it accurately.
- If Google changes CLI output or authentication, collection should fail visibly rather than fabricate quota.
- iOS may suspend dashboard refresh while the app is backgrounded; opening it again triggers a fresh API read.
