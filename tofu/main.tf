locals {
  tags = {
    Project   = "dashboards"
    Purpose   = "integration-test"
    ManagedBy = "opentofu"
  }

  agent_tags = {
    Project   = "dashboards"
    Purpose   = "agent-vm"
    ManagedBy = "opentofu"
  }
}

# ---------------------------------------------------------------------------
# IAM: the instance gets a role (temporary credentials via the instance
# profile), never embedded access keys. SSM core permissions provide
# Session Manager access, so inbound SSH is not required.
# ---------------------------------------------------------------------------

resource "aws_iam_role" "instance" {
  name = "${var.name_prefix}-instance"

  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Sid       = "EC2AssumeRole"
        Effect    = "Allow"
        Principal = { Service = "ec2.amazonaws.com" }
        Action    = "sts:AssumeRole"
      }
    ]
  })

  tags = local.tags
}

resource "aws_iam_role_policy_attachment" "instance_ssm" {
  role       = aws_iam_role.instance.name
  policy_arn = "arn:aws:iam::aws:policy/AmazonSSMManagedInstanceCore"
}

resource "aws_iam_instance_profile" "instance" {
  name = "${var.name_prefix}-instance"
  role = aws_iam_role.instance.name

  tags = local.tags
}

# ---------------------------------------------------------------------------
# Security group: no ingress by default. SSH is added only when
# var.allowed_ssh_cidr is set.
# ---------------------------------------------------------------------------

resource "aws_security_group" "integration_test" {
  name        = "${var.name_prefix}-sg"
  description = "Integration-test instance: no inbound by default, optional SSH from a single CIDR."

  dynamic "ingress" {
    for_each = var.allowed_ssh_cidr != "" ? [var.allowed_ssh_cidr] : []
    content {
      description = "SSH from the configured CIDR"
      from_port   = 22
      to_port     = 22
      protocol    = "tcp"
      cidr_blocks = [ingress.value]
    }
  }

  egress {
    description = "All outbound (package mirrors, image registries)"
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }

  tags = merge(local.tags, {
    Name = "${var.name_prefix}-sg"
  })
}

# ---------------------------------------------------------------------------
# Launch templates + instances. The templates carry the hardened baseline
# (IMDSv2 required, encrypted root volume, instance profile, bootstrap).
# Hosts run on Graviton, matching the arm64 AMI, so the bootc image is
# built natively for its target architecture and the display-geometry
# tests run headless; boot and kiosk verification happen on the
# Raspberry Pi hardware itself.
# ---------------------------------------------------------------------------

resource "aws_launch_template" "integration_test" {
  name_prefix   = "${var.name_prefix}-"
  image_id      = var.ami_id
  instance_type = var.instance_type

  key_name = var.ssh_key_name != "" ? var.ssh_key_name : null

  iam_instance_profile {
    name = aws_iam_instance_profile.instance.name
  }

  metadata_options {
    http_endpoint               = "enabled"
    http_tokens                 = "required"
    http_put_response_hop_limit = 1
  }

  block_device_mappings {
    device_name = "/dev/sda1"

    ebs {
      encrypted   = true
      volume_type = "gp3"
      volume_size = 60
    }
  }

  user_data = filebase64("${path.module}/scripts/bootstrap.sh")

  tag_specifications {
    resource_type = "instance"
    tags          = local.tags
  }

  tag_specifications {
    resource_type = "volume"
    tags          = local.tags
  }

  tags = merge(local.tags, {
    Name = "${var.name_prefix}-lt"
  })
}

resource "aws_instance" "integration_test" {
  launch_template {
    id      = aws_launch_template.integration_test.id
    version = "$Latest"
  }

  vpc_security_group_ids = [aws_security_group.integration_test.id]

  tags = merge(local.tags, {
    Name = var.name_prefix
  })
}

# ---------------------------------------------------------------------------
# Standing agent VM (optional, count-gated by var.agent_vm_enabled). Same
# hardened baseline as the integration-test host, with the agent
# bootstrap (adds Node.js/pnpm and the GitLab Runner package) and its
# own tag set.
# ---------------------------------------------------------------------------

resource "aws_launch_template" "agent" {
  name_prefix   = "${var.name_prefix}-agent-"
  image_id      = var.ami_id
  instance_type = var.instance_type

  key_name = var.ssh_key_name != "" ? var.ssh_key_name : null

  iam_instance_profile {
    name = aws_iam_instance_profile.instance.name
  }

  metadata_options {
    http_endpoint               = "enabled"
    http_tokens                 = "required"
    http_put_response_hop_limit = 1
  }

  block_device_mappings {
    device_name = "/dev/sda1"

    ebs {
      encrypted   = true
      volume_type = "gp3"
      volume_size = 60
    }
  }

  user_data = filebase64("${path.module}/scripts/bootstrap-agent.sh")

  tag_specifications {
    resource_type = "instance"
    tags          = local.agent_tags
  }

  tag_specifications {
    resource_type = "volume"
    tags          = local.agent_tags
  }

  tags = merge(local.agent_tags, {
    Name = "${var.name_prefix}-agent-lt"
  })
}

resource "aws_instance" "agent" {
  count = var.agent_vm_enabled ? 1 : 0

  launch_template {
    id      = aws_launch_template.agent.id
    version = "$Latest"
  }

  vpc_security_group_ids = [aws_security_group.integration_test.id]

  tags = merge(local.agent_tags, {
    Name = "${var.name_prefix}-agent"
  })
}
