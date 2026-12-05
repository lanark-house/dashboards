### Integration-test infrastructure (OpenTofu)

This module provisions EC2 hosts for the dashboards project, all
running Rocky Linux 10 (Official) on Graviton (aarch64) from the AWS
Marketplace product `prod-3xyej43miofh4`:

- An ephemeral integration-test instance that builds the arm64 bootc
  image natively and runs the headless integration tests, including
  display-geometry checks at the target 1080×1920 portrait size.
  Boot and kiosk verification happen on the Raspberry Pi hardware
  itself, not in the cloud.
- Optionally, the standing agent VM used for app builds and as a
  GitLab Runner host. It is provisioned only when
  `agent_vm_enabled = true` (default `false`), from its own launch
  template with the agent bootstrap (`scripts/bootstrap-agent.sh`),
  which adds Node.js/pnpm and the GitLab Runner package (installed,
  not registered) to the common tooling.

Each host is defined by an EC2 launch template carrying the hardened
baseline — IMDSv2 required, encrypted gp3 root volume, an IAM instance
profile (SSM Session Manager access, no inbound SSH by default) — and
a bootstrap script that installs podman, Chromium, and git.

State lives in the GitLab-managed Terraform/OpenTofu HTTP backend for
this project (state name `dashboards-integration`), injected by the CI
component; there is deliberately no backend block in this module. This
module manages no secrets — AWS credentials are short-lived tokens
from the OIDC exchange, and the state holds resource IDs, addresses,
and configuration only — so the state is used without an additional
encryption passphrase. If a secret ever enters the module, that
decision gets revisited.

### Pipeline

The root `.gitlab-ci.yml` runs this module through the official
OpenTofu CI/CD component (`full-pipeline`): format/validate on merge
requests, plan on the default branch, and **apply and destroy as
manual jobs** — destroy never runs automatically and never runs in
merge-request or tag pipelines.

### Feature flag: `agent_vm_enabled`

Whether the standing agent VM is provisioned is controlled by the
GitLab feature flag named `agent_vm_enabled` on this project — flip
it under **Deploy → Feature Flags**. Before each plan, apply, and
destroy, a hook script (`.gitlab/ci/hooks/`) resolves the flag into
`TF_VAR_agent_vm_enabled`:

1. A manually set `TF_VAR_agent_vm_enabled` (CI/CD variable or a
   manual pipeline run) wins over the flag.
2. Otherwise the flag's active state is read through the GitLab API,
   using `FEATURE_FLAGS_TOKEN` when set and the job token otherwise.
3. Any lookup failure defaults to `false` with a warning in the job
   log; the lookup never fails the pipeline.

If the job token cannot read feature flags in this project's
configuration, set `FEATURE_FLAGS_TOKEN` to a token with read access
to the project.

### CI/CD variables to set

Set these on the project (Settings → CI/CD → Variables). No static AWS
credentials are used anywhere; the pipeline exchanges a GitLab OIDC id
token for temporary credentials.

The exchange is gated by pipeline ref. Default-branch pipelines assume
the write role (`GITLAB_CI_ROLE_ARN`), whose trust policy only accepts
default-branch tokens, and a failed exchange fails the job. All other
pipelines (merge requests, other branches, tags) assume the read-only
plan role (`GITLAB_CI_PLAN_ROLE_ARN`) when it is set — a failed exchange
there only logs a warning and the job continues without AWS
credentials — and skip AWS authentication entirely when it is not set.

| Variable | Notes |
|---|---|
| `GITLAB_CI_ROLE_ARN` | ARN of the IAM role the pipeline assumes via OIDC (see below). Masked. |
| `GITLAB_CI_PLAN_ROLE_ARN` | ARN of the read-only plan role assumed on non-default-branch pipelines. Masked. Managed in tofu.iac (platforms/gitlab), like `GITLAB_CI_ROLE_ARN`. |
| `TF_VAR_ami_id` | Rocky Linux 10 (Official) aarch64 AMI ID in the target region (AWS Marketplace product `prod-3xyej43miofh4`). |
| `TF_VAR_aws_account_id` | AWS account ID; the provider refuses to run against any other account. |
| `FEATURE_FLAGS_TOKEN` | Optional. Token used to read the `agent_vm_enabled` feature flag if the job token cannot; see the feature flag section above. |
| `TF_VAR_agent_vm_enabled` | Optional manual override for the feature flag; normally set by the pipeline from the flag. |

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
