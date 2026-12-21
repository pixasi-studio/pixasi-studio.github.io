#!/bin/bash
set -euo pipefail
apt-get update
DEBIAN_FRONTEND=noninteractive apt-get install -y curl git python3 jq dbus-user-session dbus-x11 gnome-keyring
id -u agycollector >/dev/null 2>&1 || useradd --create-home --shell /bin/bash agycollector
if [ ! -x /home/agycollector/.local/bin/agy ]; then
  runuser -u agycollector -- bash -lc 'curl -fsSL https://antigravity.google/cli/install.sh | bash'
fi
if [ ! -d /opt/ai-usage-tracker/.git ]; then
  git clone --depth 1 https://github.com/pixasi-studio/pixasi-studio.github.io.git /opt/ai-usage-tracker
fi
# Fetch the ingest token from Secret Manager using the VM's attached service identity.
META="http://metadata.google.internal/computeMetadata/v1"
TOKEN="$(curl -fsS -H 'Metadata-Flavor: Google' "$META/instance/service-accounts/default/token" | jq -r .access_token)"
PROJECT="$(curl -fsS -H 'Metadata-Flavor: Google' "$META/project/project-id")"
SECRET="$(curl -fsS -H 'Metadata-Flavor: Google' "$META/instance/attributes/ingest-secret")"
WORKER="$(curl -fsS -H 'Metadata-Flavor: Google' "$META/instance/attributes/worker-url")"
SECRET_JSON="$(curl -fsS -H "Authorization: Bearer $TOKEN" "https://secretmanager.googleapis.com/v1/projects/$PROJECT/secrets/$SECRET/versions/latest:access")"
INGEST="$(printf '%s' "$SECRET_JSON" | jq -r .payload.data | base64 -d)"
install -d -m 0755 /etc
umask 077
printf 'WORKER_URL=%s\nINGEST_TOKEN=%s\nAGY_BIN=/home/agycollector/.local/bin/agy\n' "$WORKER" "$INGEST" > /etc/ai-usage-tracker.env
chmod 600 /etc/ai-usage-tracker.env
chown root:root /etc/ai-usage-tracker.env
install -m 0644 /opt/ai-usage-tracker/ai-usage-tracker/cloud-gcp/collector.service /etc/systemd/system/ai-usage-collector.service
install -m 0644 /opt/ai-usage-tracker/ai-usage-tracker/cloud-gcp/collector.timer /etc/systemd/system/ai-usage-collector.timer
chown -R agycollector:agycollector /home/agycollector
loginctl enable-linger agycollector
systemctl daemon-reload
echo "VM_BOOTSTRAP_COMPLETE"
echo "Next: SSH to this VM, authenticate agy as agycollector, verify keyring access, then enable the timer."
