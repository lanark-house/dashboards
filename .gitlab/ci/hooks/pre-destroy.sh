# Sourced by the OpenTofu CI component before a destroying `tofu apply`.
# Resolves the agent_vm_enabled feature flag into TF_VAR_agent_vm_enabled.
. "${CI_PROJECT_DIR:-.}/.gitlab/ci/hooks/resolve-agent-vm-flag.sh"
