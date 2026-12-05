#!/bin/sh
# Exchanges the GitLab OIDC id token for temporary AWS credentials via
# STS AssumeRoleWithWebIdentity. Sourced by the OpenTofu component jobs
# (enable_id_tokens) before any tofu command runs. The role ARN comes
# from the GITLAB_CI_ROLE_ARN CI/CD variable; no static AWS credentials
# are stored anywhere.
set -eu

if ! command -v aws >/dev/null 2>&1; then
  apk add --no-cache aws-cli
fi

aws_sts_output=$(aws sts assume-role-with-web-identity \
  --role-arn "${GITLAB_CI_ROLE_ARN}" \
  --role-session-name "GitLabRunner-${CI_PROJECT_ID}-${CI_PIPELINE_ID}" \
  --web-identity-token "${GITLAB_OIDC_TOKEN}" \
  --duration-seconds 3600 \
  --query 'Credentials.[AccessKeyId,SecretAccessKey,SessionToken]' \
  --output text)

# shellcheck disable=SC2046
export $(printf "AWS_ACCESS_KEY_ID=%s AWS_SECRET_ACCESS_KEY=%s AWS_SESSION_TOKEN=%s" $aws_sts_output)

aws sts get-caller-identity
