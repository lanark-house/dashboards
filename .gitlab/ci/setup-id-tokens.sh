#!/bin/sh
# Exchanges the GitLab OIDC id token for temporary AWS credentials via
# STS AssumeRoleWithWebIdentity. Sourced by the OpenTofu component jobs
# (enable_id_tokens) before any tofu command runs. Role ARNs come from
# CI/CD variables; no static AWS credentials are stored anywhere.
#
# Which role is assumed depends on the pipeline ref:
# - Default-branch pipelines assume GITLAB_CI_ROLE_ARN (the write role).
#   Its trust policy only accepts tokens issued for the default branch,
#   and a failed exchange fails the job.
# - All other pipelines (merge requests, other branches, tags) assume
#   the read-only GITLAB_CI_PLAN_ROLE_ARN when it is set; a failed
#   exchange logs a warning and the job continues without AWS
#   credentials. When it is not set, AWS authentication is skipped.
# The token exchange targets the ca-west-1 regional STS endpoint.
set -eu

AWS_REGION="${AWS_REGION:-ca-west-1}"
AWS_DEFAULT_REGION="${AWS_DEFAULT_REGION:-$AWS_REGION}"
export AWS_REGION AWS_DEFAULT_REGION

_assume_role() {
  aws sts assume-role-with-web-identity \
    --region "$AWS_REGION" \
    --role-arn "$1" \
    --role-session-name "GitLabRunner-${CI_PROJECT_ID}-${CI_PIPELINE_ID}" \
    --web-identity-token "${GITLAB_OIDC_TOKEN}" \
    --duration-seconds 3600 \
    --query 'Credentials.[AccessKeyId,SecretAccessKey,SessionToken]' \
    --output text
}

_role_arn=""
_role_required=false

if [ -n "${CI_COMMIT_BRANCH:-}" ] && [ "${CI_COMMIT_BRANCH}" = "${CI_DEFAULT_BRANCH:-}" ]; then
  _role_arn="${GITLAB_CI_ROLE_ARN:-}"
  _role_required=true
elif [ -n "${GITLAB_CI_PLAN_ROLE_ARN:-}" ]; then
  _role_arn="${GITLAB_CI_PLAN_ROLE_ARN}"
fi

if [ -z "${_role_arn}" ]; then
  if [ "${_role_required}" = "true" ]; then
    echo "setup-id-tokens: GITLAB_CI_ROLE_ARN is not set" >&2
    return 1
  fi
  echo "setup-id-tokens: skipping AWS authentication on ref ${CI_COMMIT_REF_NAME:-unknown}; GITLAB_CI_PLAN_ROLE_ARN is not set"
  return 0
fi

if ! command -v aws >/dev/null 2>&1; then
  apk add --no-cache aws-cli
fi

if [ "${_role_required}" = "true" ]; then
  aws_sts_output=$(_assume_role "${_role_arn}")
  # shellcheck disable=SC2046
  export $(printf "AWS_ACCESS_KEY_ID=%s AWS_SECRET_ACCESS_KEY=%s AWS_SESSION_TOKEN=%s" $aws_sts_output)
  aws sts get-caller-identity
elif aws_sts_output=$(_assume_role "${_role_arn}"); then
  # shellcheck disable=SC2046
  export $(printf "AWS_ACCESS_KEY_ID=%s AWS_SECRET_ACCESS_KEY=%s AWS_SESSION_TOKEN=%s" $aws_sts_output)
  aws sts get-caller-identity
else
  echo "setup-id-tokens: warning: could not assume the plan role; continuing without AWS credentials" >&2
fi

unset _role_arn _role_required aws_sts_output
