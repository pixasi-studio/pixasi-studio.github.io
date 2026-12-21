#!/usr/bin/env bash
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
: "${PROJECT_ID:?Set PROJECT_ID}"
: "${WORKER_URL:?Set WORKER_URL to the deployed Cloudflare Worker URL}"
: "${TOKEN_FILE:?Set TOKEN_FILE to the private .cloud-ingest-token file}"
REGION="${REGION:-me-central1}"
ZONE="${ZONE:-${REGION}-a}"
VM_NAME="${VM_NAME:-ai-usage-collector}"
SA_NAME="ai-usage-collector"
SECRET_NAME="tracker-ingest-token"
SA_EMAIL="$SA_NAME@$PROJECT_ID.iam.gserviceaccount.com"

[[ -f "$TOKEN_FILE" ]] || { echo "Token file not found: $TOKEN_FILE" >&2; exit 1; }
gcloud config set project "$PROJECT_ID"
gcloud services enable compute.googleapis.com secretmanager.googleapis.com
if ! gcloud iam service-accounts describe "$SA_EMAIL" >/dev/null 2>&1; then
  gcloud iam service-accounts create "$SA_NAME" --display-name="AI Usage Tracker collector"
fi
if ! gcloud secrets describe "$SECRET_NAME" >/dev/null 2>&1; then
  gcloud secrets create "$SECRET_NAME" --replication-policy=automatic
fi
gcloud secrets versions add "$SECRET_NAME" --data-file="$TOKEN_FILE"
gcloud secrets add-iam-policy-binding "$SECRET_NAME" \
  --member="serviceAccount:$SA_EMAIL" \
  --role="roles/secretmanager.secretAccessor"
if gcloud compute instances describe "$VM_NAME" --zone="$ZONE" >/dev/null 2>&1; then
  echo "VM $VM_NAME already exists in $ZONE. No duplicate VM was created."
else
  gcloud compute instances create "$VM_NAME" \
    --zone="$ZONE" --machine-type=e2-small --boot-disk-size=20GB \
    --service-account="$SA_EMAIL" \
    --scopes=https://www.googleapis.com/auth/cloud-platform \
    --metadata="worker-url=$WORKER_URL,ingest-secret=$SECRET_NAME" \
    --metadata-from-file="startup-script=$HERE/vm-startup.sh"
fi
echo
echo "VM provisioned. Allow startup to finish, then connect using Google Cloud Console SSH."
echo "Authenticate agy on the VM and verify collection before enabling its five-minute timer."
