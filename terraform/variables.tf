variable "aws_region" {
  description = "AWS Region to deploy resources into"
  type        = string
  default     = "us-east-1"
}

variable "environment" {
  description = "Deployment environment (e.g. dev, staging, production)"
  type        = string
  default     = "production"
}

variable "project_name" {
  description = "Project name prefix for AWS resources"
  type        = string
  default     = "territoryiq"
}

variable "db_name" {
  description = "PostgreSQL Database name"
  type        = string
  default     = "territoryiq"
}

variable "db_username" {
  description = "PostgreSQL Database admin username"
  type        = string
  default     = "territoryiq_admin"
}

variable "db_password" {
  description = "PostgreSQL Database admin password"
  type        = string
  sensitive   = true
}

variable "db_instance_class" {
  description = "RDS Instance Class"
  type        = string
  default     = "db.t4g.micro"
}

variable "groq_api_key" {
  description = "Groq API key for natural language intent extraction"
  type        = string
  default     = ""
  sensitive   = true
}

variable "jwt_secret" {
  description = "Secret key for JWT token signing"
  type        = string
  sensitive   = true
}

variable "email_user" {
  description = "SMTP Email User for sending representative notifications"
  type        = string
  default     = ""
}

variable "email_pass" {
  description = "SMTP App Password for sending representative notifications"
  type        = string
  default     = ""
  sensitive   = true
}

