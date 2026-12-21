# Contributing Guidelines

Thank you for contributing to the Bootc Base Infrastructure and Dashboard Framework!

---

## Local Development & Container Validation

### 1. Prerequisites
- Node.js (v20+) & `pnpm`
- Podman or Docker with Buildx enabled

### 2. Validating Containerfile Build Locally

To test the host image build locally with Podman, export the application tree first, then build the host image (the README's Building Locally section shows both steps):

```bash
podman build --platform linux/arm64 -t dashboard-bootc:local -f bootc/Containerfile .
```

### 3. Application Development Workflow

```bash
# Install dependencies
pnpm install

# Run TypeScript & Linter validation
pnpm run lint
pnpm exec tsc --noEmit

# Build production assets
pnpm run build
```

---

## PR Submission & Guidelines

1. **Commit Messages**: Follow Conventional Commits format (e.g., `feat: ...`, `fix: ...`, `docs: ...`, `ci: ...`).
2. **Branch Naming**: Use descriptive branch names (`feature/`, `fix/`, `chore/`).
3. **Target Platform**: The host image targets `linux/arm64` (Raspberry Pi 4); ensure changes to the `bootc/` Containerfiles build successfully for that platform.
4. **Action SHA Pinning**: Any updates to GitHub Actions workflow files must exact-pin third-party actions to full commit SHAs with version comments.
