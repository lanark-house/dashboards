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

## CI/CD Workflow (`.github/workflows/bootc-build.yml`)

The GitHub Actions workflow automates container compilation and raw/qcow2 disk image generation via `bootc-image-builder`:

1. **Build Container Image**:
   ```yaml
   - name: Build OCI Container Image
     env:
       WIFI_SSID: ${{ secrets.WIFI_SSID }}
       WIFI_PASSWORD: ${{ secrets.WIFI_PASSWORD }}
     run: |
       podman build \
         --build-arg WIFI_SSID="$WIFI_SSID" \
         --build-arg WIFI_PASSWORD="$WIFI_PASSWORD" \
         -f bootc/Containerfile \
         -t dashboard-bootc:latest .
   ```
   Requires GitHub Repository Secrets `WIFI_SSID` and `WIFI_PASSWORD` (if Wi-Fi auto-configuration is desired).

2. **Generate Disk Image (`.qcow2`)**:
   ```bash
   podman run --rm --privileged \
     -v /var/lib/containers/storage:/var/lib/containers/storage \
     -v $(pwd)/output:/output \
     quay.io/bootc/bootc-image-builder:latest \
     --type qcow2 --local dashboard-bootc:latest
   ```

3. **Upload Disk Image Artifact**:
   Uploads the generated qcow2 disk image (`output/qcow2/disk.qcow2`) as a workflow artifact named `dashboard-bootc-qcow2` using `actions/upload-artifact@v4`.
