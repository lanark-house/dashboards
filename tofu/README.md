### Integration-test infrastructure (OpenTofu)

This module provisions EC2 hosts for the dashboards project, all
running Rocky Linux 10 (Official) on Graviton (aarch64) from the AWS
Marketplace product `prod-3xyej43miofh4`:

- An ephemeral integration-test instance that boots the bootc qcow2 in
  an in-guest VM with a virtual display, so the kiosk stack can be
  exercised at the target 1080×1920 portrait geometry before the image
  is deployed to physical hardware.
- Optionally, the standing agent VM used for app builds and as a
  GitLab Runner host. It is provisioned only when
  `agent_vm_enabled = true` (default `false`), from its own launch
  template with the agent bootstrap (`scripts/bootstrap-agent.sh`),
  which adds Node.js/pnpm and the GitLab Runner package (installed,
  not registered) to the common tooling.

Hosts default to Graviton bare metal (`c7g.metal`) because KVM is the
point: virtual Graviton instances do not expose virtualization
extensions, and nested virtualization is an Intel-only EC2 feature, so
bare metal is what makes `/dev/kvm` available to boot the arm64 qcow2
natively.

Each host is defined by an EC2 launch template carrying the hardened
baseline — IMDSv2 required, encrypted gp3 root volume, an IAM instance
profile (SSM Session Manager access, no inbound SSH by default) — and
a bootstrap script that installs podman, QEMU/KVM tooling, Chromium,
and the `vkms` virtual display module.

State lives in the GitLab-managed Terraform/OpenTofu HTTP backend for
this project (state name `dashboards-integration`), injected by the CI
component; there is deliberately no backend block in this module.

### Pipeline

The root `.gitlab-ci.yml` runs this module through the official
OpenTofu CI/CD component (`full-pipeline`): format/validate on merge
requests, plan on the default branch, and **apply and destroy as
manual jobs** — destroy never runs automatically and never runs in
merge-request or tag pipelines.

### CI/CD variables to set

Set these on the project (Settings → CI/CD → Variables). No static AWS
credentials are used anywhere; the pipeline exchanges a GitLab OIDC id
token for temporary credentials.

| Variable | Notes |
|---|---|
| `GITLAB_CI_ROLE_ARN` | ARN of the IAM role the pipeline assumes via OIDC (see below). Masked. |
| `TOFU_ENCRYPTION_PASSPHRASE` | Passphrase for OpenTofu state/plan encryption in CI. Masked, random, stored in a password manager. |
| `TF_VAR_ami_id` | Rocky Linux 10 (Official) aarch64 AMI ID in the target region (AWS Marketplace product `prod-3xyej43miofh4`). |
| `TF_VAR_aws_account_id` | AWS account ID; the provider refuses to run against any other account. |

### AWS-side setup still needed

One IAM role must exist before the pipeline can run, with a trust
policy that lets GitLab's OIDC provider federate into it, scoped to
this project and its default branch:

- Identity provider: `gitlab.com` (OIDC), if not already present in
  the account.
- Role trust policy:
  - Principal: the `gitlab.com` OIDC provider (Federated).
  - Action: `sts:AssumeRoleWithWebIdentity`.
  - Condition (`StringEquals`):
    - `gitlab.com:sub` = `project_path:lanark.house/dashboards:ref_type:branch:ref:main`
    - `gitlab.com:project_id` = `89893921`
- Role permissions: scoped to creating/terminating the integration
  test instance, its launch template, security group, and the instance
  role/profile defined in `main.tf` (EC2 + IAM PassRole limited to
  this module's resources).
- Set the role's ARN as the `GITLAB_CI_ROLE_ARN` CI/CD variable.

Local runs, when needed, use a named AWS CLI profile holding temporary
credentials (for example via IAM Identity Center); long-term access
keys are not used.
