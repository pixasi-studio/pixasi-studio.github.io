# AI Usage Tracker 3.0 — Google Cloud collector

This deployment removes the Mac as a runtime dependency. A small Compute Engine VM runs the official Antigravity CLI and uploads its JSON quota snapshot to the Cloudflare Worker. The iPhone dashboard reads the latest snapshot.

## Important accuracy and security notes

- The collector runs the documented `agy usage --json` command. It does not scrape account pages or call undocumented quota endpoints.
- Google documents Linux CLI installation and a headless `agy login --no-browser` flow. Authentication is completed directly on the VM using the one-time URL/code flow. Never paste Google authorization codes or credentials into ChatGPT.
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

### A. Deploy the Cloudflare API

From `ai-usage-tracker/cloudflare`:

1. Run `npx wrangler login`.
2. Create a D1 database: `npx wrangler d1 create ai-usage-tracker`.
3. Copy the returned database ID into `wrangler.jsonc`, replacing `REPLACE_WITH_D1_DATABASE_ID`.
4. Apply migrations: `npx wrangler d1 migrations apply ai-usage-tracker --remote`.
5. Generate a random ingest token and store it in a local file that is not committed:
   `openssl rand -hex 32 > .cloud-ingest-token`
6. Set the Worker secret: `npx wrangler secret put INGEST_TOKEN < .cloud-ingest-token`.
7. Deploy: `npx wrangler deploy`.
8. Keep the token file private. It is needed once to place the same value in Google Secret Manager.

### B. Create the VM

In Google Cloud Shell, set these variables (replace the values):

```bash
export PROJECT_ID="YOUR_PROJECT_ID"
export REGION="me-central1"
export ZONE="me-central1-a"
export VM_NAME="ai-usage-collector"
export WORKER_URL="https://YOUR-WORKER.workers.dev"
gcloud config set project "$PROJECT_ID"
gcloud services enable compute.googleapis.com secretmanager.googleapis.com
```

Create a dedicated VM service identity and grant it access only to the collector token secret:

```bash
gcloud iam service-accounts create ai-usage-collector
gcloud secrets create tracker-ingest-token --replication-policy=automatic
```

Upload the token file created in step A (transfer it securely into Cloud Shell first; do not put its contents in a command or chat):

```bash
gcloud secrets versions add tracker-ingest-token --data-file=.cloud-ingest-token
gcloud secrets add-iam-policy-binding tracker-ingest-token \
  --member="serviceAccount:ai-usage-collector@$PROJECT_ID.iam.gserviceaccount.com" \
  --role="roles/secretmanager.secretAccessor"
```

Create a VM with a persistent boot disk:

```bash
gcloud compute instances create "$VM_NAME" \
  --zone="$ZONE" --machine-type=e2-small --boot-disk-size=20GB \
  --service-account="ai-usage-collector@$PROJECT_ID.iam.gserviceaccount.com" \
  --scopes=https://www.googleapis.com/auth/cloud-platform \
  --metadata=worker-url="$WORKER_URL",ingest-secret=tracker-ingest-token \
  --metadata-from-file=startup-script=vm-startup.sh
```

The VM startup script installs the Linux CLI and collector files, retrieves the ingest token from Secret Manager using the VM service identity, and writes `/etc/ai-usage-tracker.env` with root ownership and mode 0600. Only the Secret Manager secret name is passed in instance metadata; the token itself is not.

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

Check Worker health and the dashboard. A first snapshot should show its collector observation timestamp and the original reset times returned by the CLI.

## Limitations

- Five-minute collection depends on the VM being running, the CLI remaining authenticated, and network availability.
- A collector observation timestamp is not a provider-issued timestamp. The dashboard must label it accurately.
- If Google changes CLI output or authentication, collection should fail visibly rather than fabricate quota.
- iOS may suspend dashboard refresh while the app is backgrounded; opening it again triggers a fresh API read.
