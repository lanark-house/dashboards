variable "aws_region" {
  description = "AWS region the integration-test instance runs in."
  type        = string
  default     = "ca-west-1"
}

variable "aws_account_id" {
  description = "AWS account ID the provider is allowed to act on; when set, the provider refuses credentials from any other account. Empty disables the guard."
  type        = string
  default     = ""
}

variable "ami_id" {
  description = "Rocky Linux 10 (Official) aarch64 AMI ID in the chosen region, from AWS Marketplace product prod-3xyej43miofh4."
  type        = string
}

variable "instance_type" {
  description = "EC2 instance type for the hosts. Graviton (aarch64), matching the Rocky Linux 10 AMI: the hosts build the arm64 bootc image natively and run the headless display-geometry integration tests."
  type        = string
  default     = "c7g.2xlarge"
}

variable "agent_vm_enabled" {
  description = "Also provision the standing agent VM from the same launch template. Driven by the GitLab feature flag of the same name: the pipeline resolves the flag into TF_VAR_agent_vm_enabled, and a manually set TF_VAR_agent_vm_enabled takes precedence over the flag."
  type        = bool
  default     = false
}

variable "ssh_key_name" {
  description = "Name of an existing EC2 key pair to attach to the instance. Empty means no key pair; access is via SSM Session Manager instead."
  type        = string
  default     = ""
}

variable "allowed_ssh_cidr" {
  description = "CIDR block allowed inbound SSH (port 22). Empty means no SSH ingress rule is created."
  type        = string
  default     = ""
}

variable "name_prefix" {
  description = "Prefix for resource names."
  type        = string
  default     = "dashboards-it"
}
