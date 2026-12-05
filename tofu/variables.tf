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
  description = "Rocky Linux 9 x86_64 AMI ID in the chosen region."
  type        = string
}

variable "instance_type" {
  description = "EC2 instance type for the integration-test host. The default is an Intel family that supports nested virtualization, which the in-guest test VM requires."
  type        = string
  default     = "c7i.2xlarge"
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
