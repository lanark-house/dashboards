#!/bin/bash
# Bootstrap for the EC2 integration-test host (Rocky Linux 10).
# Installs the container / VM / browser tooling the display-geometry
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
  qemu-kvm \
  libvirt \
  virt-install \
  chromium \
  git \
  kernel-modules-extra

# Virtual kernel mode-setting driver: provides a virtual display on
# headless hosts so the guest compositor sees a real connector/mode.
# Best effort: not all kernels ship it.
modprobe vkms || echo "vkms module not available on this kernel"

{
  echo "--- tool versions ---"
  podman --version || true
  qemu-kvm --version || true
  chromium --version || true
  git --version || true
  echo "--- loaded display modules ---"
  lsmod | grep -E 'vkms|drm' || true
} >>"$LOG" 2>&1

touch /var/log/dashboards-bootstrap.done
echo "=== bootstrap done: $(date -Is) ==="
