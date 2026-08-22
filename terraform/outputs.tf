output "s3_frontend_bucket_name" {
  description = "Name of the S3 bucket hosting React static build"
  value       = aws_s3_bucket.frontend.id
}

output "s3_frontend_website_url" {
  description = "HTTP Website URL of the deployed S3 frontend"
  value       = "http://${aws_s3_bucket.frontend.id}.s3-website-us-east-1.amazonaws.com"
}

output "s3_data_bucket_name" {
  description = "Name of the S3 bucket storing Excel datasets and reports"
  value       = aws_s3_bucket.data_storage.id
}

output "ecr_repository_url" {
  description = "URL of the AWS ECR Repository for the FastAPI backend"
  value       = aws_ecr_repository.backend.repository_url
}

output "rds_endpoint" {
  description = "Endpoint address of the AWS RDS PostgreSQL instance"
  value       = aws_db_instance.postgres.endpoint
}

output "ec2_backend_public_ip" {
  description = "Elastic Public IP address of the AWS Free Tier EC2 backend instance"
  value       = aws_eip.backend.public_ip
}

output "ec2_backend_api_url" {
  description = "API Endpoint URL of the AWS Free Tier EC2 backend"
  value       = "http://${aws_eip.backend.public_ip}:8000"
}
