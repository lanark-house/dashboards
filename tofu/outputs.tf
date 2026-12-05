output "launch_template_id" {
  description = "ID of the integration-test launch template."
  value       = aws_launch_template.integration_test.id
}

output "instance_id" {
  description = "ID of the integration-test EC2 instance."
  value       = aws_instance.integration_test.id
}

output "instance_private_ip" {
  description = "Private IP address of the integration-test EC2 instance."
  value       = aws_instance.integration_test.private_ip
}

output "agent_launch_template_id" {
  description = "ID of the agent VM launch template."
  value       = aws_launch_template.agent.id
}

output "agent_instance_id" {
  description = "ID of the standing agent VM EC2 instance. Empty when var.agent_vm_enabled is false."
  value       = try(one(aws_instance.agent[*].id), "")
}

output "agent_instance_private_ip" {
  description = "Private IP address of the standing agent VM EC2 instance. Empty when var.agent_vm_enabled is false."
  value       = try(one(aws_instance.agent[*].private_ip), "")
}
