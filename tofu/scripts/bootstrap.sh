#!/bin/bash
# Bootstrap for the EC2 integration-test host (Rocky Linux 10).
# Installs the container and browser tooling the display-geometry
# integration tests need and records tool versions to the log below.
set -uo pipefail

LOG=/var/log/dashboards-bootstrap.log
exec >>"$LOG" 2>&1

echo "=== bootstrap start: $(date -Is) ==="

dnf -y update
dnf -y install \
  podman \
  buildah \
  skopeo \
  chromium \
  git

{
  echo "--- tool versions ---"
  podman --version || true
  chromium --version || true
  git --version || true
} >>"$LOG" 2>&1

touch /var/log/dashboards-bootstrap.done
echo "=== bootstrap done: $(date -Is) ==="
