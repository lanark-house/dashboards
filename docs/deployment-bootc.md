# Fedora IoT bootc Kiosk Deployment Guide

## Architecture Context

This document details deployment of the 9:16 Vertical Dashboard Framework inside an immutable **Fedora IoT `bootc`** container image configured for auto-starting Chromium in full kiosk mode.

---

## File Structure

The `bootc` environment and kiosk orchestration files are organized as follows:

```text
.
├── .github/
│   └── workflows/
│       └── build.yml
├── docs/
│   └── deployment-bootc.md
├── bootc/
│   ├── Containerfile
│   ├── Containerfile.builder
│   ├── Containerfile.dashboard
│   ├── Containerfile.host-base
│   ├── systemd/
│   │   ├── dashboard-nextjs.service
│   │   └── kiosk.service
│   └── scripts/
│       └── launch-kiosk.sh
```

---

## Container Build (`bootc/Containerfile`)

The host image is assembled from separate builds:
1. `bootc/Containerfile.builder` builds the Next.js application and exports its standalone server tree, which the host build consumes as `app-dist/` in its build context.
2. `bootc/Containerfile` packages Node.js, the X11 display server, unclutter, and essential fonts onto the chromium.bootc base: the Fedora IoT 45 bootc image plus the Chromium layer.
3. It installs and enables the systemd service definitions that orchestrate boot behavior.
4. It carries no network credentials: Wi-Fi is provisioned per host at install time, never as a build argument.

---

## Chromium Kiosk Configuration (`bootc/scripts/launch-kiosk.sh`)

To ensure uninterrupted rendering without browser UI noise, popups, or update prompts in a 9:16 portrait display (1080x1920), Chromium is launched via `/opt/dashboard/scripts/launch-kiosk.sh`:

```bash
#!/bin/bash

# Hide mouse cursor activity
unclutter -idle 0.1 -root &

# Launch Chromium in kiosk mode
chromium-browser \
  --kiosk \
  --no-first-run \
  --no-errdialogs \
  --disable-infobars \
  --disable-session-crashed-bubble \
  --simulate-outdated-no-au='Tue, 31 Dec 2099 23:59:59 GMT' \
  --window-size=1080,1920 \
  --window-position=0,0 \
  http://localhost:3000
```

---

## Systemd Service Management

### 1. Next.js Application Service (`/etc/systemd/system/dashboard-nextjs.service`)
```ini
[Unit]
Description=Dashboard Next.js Service
After=network.target

[Service]
Type=simple
User=root
WorkingDirectory=/opt/dashboard
ExecStart=/usr/bin/npm run start
Restart=always
RestartSec=3

[Install]
WantedBy=multi-user.target
```

### 2. Kiosk Browser Service (`/etc/systemd/system/kiosk.service`)
```ini
[Unit]
Description=Chromium Kiosk Service
After=dashboard-nextjs.service
Wants=dashboard-nextjs.service

[Service]
Type=simple
User=root
Environment=DISPLAY=:0
ExecStart=/usr/bin/xinit /opt/dashboard/scripts/launch-kiosk.sh -- :0 vt7
Restart=always
RestartSec=5

[Install]
WantedBy=graphical.target
```

---

## CI/CD

Two pipelines build the host image from the same Containerfiles:

- **GitHub Actions** (`.github/workflows/build.yml`) builds the application and the host image on native arm64 runners and publishes `ghcr.io/lanark-house/dashboards` (tags `latest` and `sha-<commit_sha>`); its disk job converts the published image with `bootc-image-builder` and uploads the raw disk image as a workflow artifact. All actions are pinned to full-length commit SHAs.
- **GitLab CI** (`.gitlab/ci/image.yml`) builds the same image in kata guests in two jobs — the host-base job commits the runtime package layers on the chromium.bootc base, and the dashboard job adds the application layers — and publishes to the project registry. A manual disk job converts the published image the same way.

Neither pipeline takes secrets. Wi-Fi is provisioned per host at install time, never as a build argument.
