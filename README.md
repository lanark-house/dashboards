# Dashboards Bootc Host Image

The bootc host image for the Frame Art Dashboard kiosk (Raspberry Pi 4 driving a Samsung The Frame in portrait). Built on the chromium.bootc base (Fedora IoT 45 plus the Chromium layer), it carries the dashboard application, the Chromium kiosk, automatic system update polling via `bootc-fetch-apply-updates.timer`, and SSH public key provisioning for remote host administration.

---

## Overview & Target Architecture

| Attribute | Specification |
| :--- | :--- |
| **Target Image Name** | Dashboards bootc host image |
| **Supported Architectures** | `linux/arm64` |
| **Base Image** | `ghcr.io/lanark-house/chromium.bootc:45` (Fedora IoT 45 + Chromium) |
| **Container Registry Target** | `ghcr.io/lanark-house/dashboards` |
| **Manifest Tag Strategy** | Tags `latest` and `sha-<commit_sha>` |
| **SSH Public Keys Source** | `https://github.com/sparksis.keys` |
| **Auto-Update Service** | `bootc-fetch-apply-updates.timer` (systemd) |

---

## Host Provisioning & Lifecycle

### 1. Building Locally

The host image builds in two steps, matching CI: the application builder exports the standalone server tree as `app-dist/`, and the host build consumes it from its build context.

```bash
# Build the application and export its standalone server tree
podman build --platform linux/arm64 -f bootc/Containerfile.builder -t app-builder .
podman create --name app-builder app-builder
podman cp app-builder:/app-dist .

# Build the bootc host image on the chromium.bootc base
podman build --platform linux/arm64 -f bootc/Containerfile -t dashboard-bootc:latest .
```

The published image is secret-free: Wi-Fi is provisioned per host at install time, never as a build argument.

### 2. Flashing & Installing via `bootc install`

To provision a target physical host or virtual machine with `bootc`:

#### Installing to a Target Disk from a Live Environment
```bash
podman run --privileged --pid=host -v /dev:/dev -v /var/lib/containers:/var/lib/containers \
  ghcr.io/lanark-house/dashboards:latest bootc install to-disk /dev/sda
```

#### Generating a Disk Image with `bootc-image-builder`
```bash
podman run \
  --rm \
  --privileged \
  --security-opt label=type:unconfined_t \
  -v /var/lib/containers/storage:/var/lib/containers/storage \
  -v $(pwd)/output:/output \
  quay.io/bootc/bootc-image-builder:latest \
  --type qcow2 \
  --local \
  ghcr.io/lanark-house/dashboards:latest
```

The automated GitHub Actions workflow (`.github/workflows/build.yml`) builds the application and the bootc host image on arm64 runners and publishes the image to GHCR; its disk job converts the published image with `bootc-image-builder` and uploads the raw disk image as a workflow artifact. The image build takes no secrets: Wi-Fi is provisioned per host at install time.

### 3. Remote Administration & SSH Access

* Authorized public SSH keys are pulled during image build from `https://github.com/sparksis.keys` and stored in the image at `/usr/share/dashboards/root-authorized_keys` with `0600` permissions; the sshd drop-in names that file as an authorized-keys file alongside the per-host default.
* Root SSH key authentication is permitted via drop-in config `/etc/ssh/sshd_config.d/40-bootstrap.conf` (`PermitRootLogin prohibit-password`). Password authentication for root remains disabled.

### 4. Automatic Update Operations

* The systemd timer `bootc-fetch-apply-updates.timer` is enabled by default.
* It periodically polls `ghcr.io/lanark-house/dashboards:latest` for updated container layers.
* When a new container image is pushed to `main`, running hosts download the delta and stage updates for seamless reboot application.

---

## Web Dashboard Framework Integration

This repository also contains the Next.js 9:16 vertical portrait dashboard application designed to run atop bootc host installations.

### Local Dashboard Development

```bash
# Install dependencies
pnpm install

# Start Next.js development server
pnpm dev

# Build production Next.js assets
pnpm run build

# Run Storybook component catalog
pnpm run storybook
```

---

## Documentation Links

* [Backstage Catalog Entity](catalog-info.yaml)
* [Style Guide](STYLE_GUIDE.md)
* [Contributing Guide](CONTRIBUTING.md)
* [License](UNLICENSE)
