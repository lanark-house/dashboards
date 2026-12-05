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
