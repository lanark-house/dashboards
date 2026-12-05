#!/bin/bash
# Bootstrap for the standing agent VM (Rocky Linux 10).
# Everything the integration-test host bootstrap installs (container
# and browser tooling), plus Node.js with pnpm for app work and the
# GitLab Runner package. The runner is installed only; registration
# happens separately.
set -uo pipefail

LOG=/var/log/dashboards-bootstrap.log
exec >>"$LOG" 2>&1

echo "=== agent bootstrap start: $(date -Is) ==="

dnf -y update
dnf -y install \
  podman \
  buildah \
  skopeo \
  chromium \
  git

# Node.js LTS from AppStream, with pnpm provided through corepack.
dnf -y install nodejs
corepack enable
corepack prepare pnpm@latest --activate

# GitLab Runner package from the official package repository.
# Installed only — no registration token is configured here.
curl -sSL "https://packages.gitlab.com/install/repositories/runner/gitlab-runner/script.rpm.sh" | bash
dnf -y install gitlab-runner

{
  echo "--- tool versions ---"
  podman --version || true
  chromium --version || true
  git --version || true
  node --version || true
  pnpm --version || true
  gitlab-runner --version || true
} >>"$LOG" 2>&1

touch /var/log/dashboards-bootstrap.done
echo "=== agent bootstrap done: $(date -Is) ==="
