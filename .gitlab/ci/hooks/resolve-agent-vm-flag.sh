# Resolves TF_VAR_agent_vm_enabled from the agent_vm_enabled GitLab
# feature flag. This file is sourced (not executed) by the hook
# scripts in this directory, which the OpenTofu CI component sources
# before its tofu invocations, so the export below reaches the tofu
# run in the same job.
#
# Resolution order:
#   1. TF_VAR_agent_vm_enabled already set in the environment (a
#      CI/CD variable or a manual pipeline run) is an override and
#      is left untouched.
#   2. The agent_vm_enabled feature flag on this project, read via
#      the GitLab API.
#   3. false. Any lookup failure defaults to not provisioning the
#      agent VM, logs a warning, and never fails the job.

_dash_resolve_agent_vm_flag() {
  if [ -n "${TF_VAR_agent_vm_enabled:-}" ]; then
    echo "agent-vm flag: TF_VAR_agent_vm_enabled already set to '${TF_VAR_agent_vm_enabled}'; keeping the manual override."
    return 0
  fi

  local dash_token_header=""
  if [ -n "${FEATURE_FLAGS_TOKEN:-}" ]; then
    dash_token_header="PRIVATE-TOKEN: ${FEATURE_FLAGS_TOKEN}"
  elif [ -n "${CI_JOB_TOKEN:-}" ]; then
    dash_token_header="JOB-TOKEN: ${CI_JOB_TOKEN}"
  else
    echo "agent-vm flag: WARNING: no FEATURE_FLAGS_TOKEN or CI_JOB_TOKEN available; defaulting TF_VAR_agent_vm_enabled=false."
    export TF_VAR_agent_vm_enabled=false
    return 0
  fi

  local dash_api_url="${CI_API_V4_URL:-https://gitlab.com/api/v4}/projects/${CI_PROJECT_ID:-}/feature_flags/agent_vm_enabled"
  local dash_response=""
  dash_response="$(curl --silent --fail --max-time 15 --header "${dash_token_header}" "${dash_api_url}" 2>/dev/null)" || dash_response=""

  if [ -z "${dash_response}" ]; then
    echo "agent-vm flag: WARNING: feature flag lookup failed (no response); defaulting TF_VAR_agent_vm_enabled=false."
    export TF_VAR_agent_vm_enabled=false
    return 0
  fi

  local dash_active=""
  if command -v python3 >/dev/null 2>&1; then
    dash_active="$(printf '%s' "${dash_response}" | python3 -c 'import json, sys; print(str(json.load(sys.stdin).get("active", False)).lower())' 2>/dev/null)" || dash_active=""
  elif command -v jq >/dev/null 2>&1; then
    dash_active="$(printf '%s' "${dash_response}" | jq -r '.active // false' 2>/dev/null)" || dash_active=""
  else
    case "${dash_response}" in
      *'"active":true'* | *'"active": true'*) dash_active="true" ;;
      *'"active":false'* | *'"active": false'*) dash_active="false" ;;
    esac
  fi

  case "${dash_active}" in
    true | false)
      export TF_VAR_agent_vm_enabled="${dash_active}"
      echo "agent-vm flag: agent_vm_enabled is ${dash_active}; TF_VAR_agent_vm_enabled=${dash_active}."
      ;;
    *)
      echo "agent-vm flag: WARNING: could not parse the feature flag response; defaulting TF_VAR_agent_vm_enabled=false."
      export TF_VAR_agent_vm_enabled=false
      ;;
  esac
  return 0
}

_dash_resolve_agent_vm_flag
