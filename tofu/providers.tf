provider "aws" {
  region = var.aws_region

  # Fail fast if the credentials in use belong to any other account.
  allowed_account_ids = var.aws_account_id != "" ? [var.aws_account_id] : null

  default_tags {
    tags = {
      Project   = "dashboards"
      Purpose   = "integration-test"
      ManagedBy = "opentofu"
    }
  }
}
