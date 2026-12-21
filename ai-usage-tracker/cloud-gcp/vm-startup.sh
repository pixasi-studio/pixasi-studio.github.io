#!/bin/bash
set -euo pipefail
apt-get update
DEBIAN_FRONTEND=noninteractive apt-get install -y curl git python3 jq dbus-x11 gnome-keyring
id -u agycollector >/dev/null 2>&1 || useradd --create-home --shell /bin/bash agycollector
if [ ! -x /home/agycollector/.local/bin/agy ]; then
  runuser -u agycollector -- bash -lc 'curl -fsSL https://antigravity.google/cli/install.sh | bash'
fi
if [ ! -d /opt/ai-usage-tracker/.git ]; then
  git clone --depth 1 https://github.com/pixasi-studio/pixasi-studio.github.io.git /opt/ai-usage-tracker
fi
install -m 0644 /opt/ai-usage-tracker/ai-usage-tracker/cloud-gcp/collector.service /etc/systemd/system/ai-usage-collector.service
install -m 0644 /opt/ai-usage-tracker/ai-usage-tracker/cloud-gcp/collector.timer /etc/systemd/system/ai-usage-collector.timer
chown -R agycollector:agycollector /home/agycollector
systemctl daemon-reload
echo "VM_BOOTSTRAP_COMPLETE"
echo "Next: SSH to this VM, authenticate agy as agycollector, then enable the timer."
