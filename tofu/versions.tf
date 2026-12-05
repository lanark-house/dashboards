terraform {
  required_version = ">= 1.10"

  # No backend block: the GitLab OpenTofu CI component injects the
  # GitLab-managed HTTP backend (auto_define_backend).

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = ">= 6.0"
    }
  }
}
