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
  description = "EC2 instance type for the hosts. The default is Graviton bare metal (c7g.metal): virtual Graviton instances do not expose virtualization extensions and nested virtualization is an Intel-only EC2 feature, so bare metal is required for KVM to boot the arm64 qcow2."
  type        = string
  default     = "c7g.metal"
}

variable "agent_vm_enabled" {
  description = "Also provision the standing agent VM from the same launch template."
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
