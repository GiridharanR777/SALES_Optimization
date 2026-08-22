resource "aws_db_instance" "postgres" {
  identifier           = "${local.name_prefix}-db"
  allocated_storage    = 20
  max_allocated_storage = 100
  storage_type         = "gp3"
  engine               = "postgres"
  engine_version       = "16.3"
  instance_class       = var.db_instance_class

  db_name  = var.db_name
  username = var.db_username
  password = var.db_password

  db_subnet_group_name   = aws_db_subnet_group.rds.name
  vpc_security_group_ids = [aws_security_group.rds.id]

  publicly_accessible = true
  skip_final_snapshot = true
  deletion_protection = false

  storage_encrypted = true

  tags = {
    Name = "${local.name_prefix}-rds-postgres"
  }
}
