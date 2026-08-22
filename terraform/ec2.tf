# ----------------------------------------------------
# AWS EC2 Free Tier Compute Layer (FastAPI Backend)
# ----------------------------------------------------

resource "aws_security_group" "backend_ec2" {
  name        = "${local.name_prefix}-ec2-backend-sg"
  description = "Security group for AWS Free Tier EC2 FastAPI backend"
  vpc_id      = aws_vpc.main.id

  ingress {
    description = "FastAPI backend port"
    from_port   = 8000
    to_port     = 8000
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }

  ingress {
    description = "HTTP traffic"
    from_port   = 80
    to_port     = 80
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }

  ingress {
    description = "SSH access"
    from_port   = 22
    to_port     = 22
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }

  egress {
    description = "Allow all outbound traffic"
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }

  tags = {
    Name = "${local.name_prefix}-ec2-backend-sg"
  }
}

data "aws_ami" "amazon_linux" {
  most_recent = true
  owners      = ["amazon"]

  filter {
    name   = "name"
    values = ["al2023-ami-2023*-x86_64"]
  }

  filter {
    name   = "virtualization-type"
    values = ["hvm"]
  }
}

resource "aws_instance" "backend" {
  ami                         = data.aws_ami.amazon_linux.id
  instance_type               = "t3.micro"
  subnet_id                   = aws_subnet.public_1.id
  vpc_security_group_ids      = [aws_security_group.backend_ec2.id]
  associate_public_ip_address = true
  user_data_replace_on_change = true

  user_data = templatefile("${path.module}/user_data.sh", {
    s3_bucket_name = aws_s3_bucket.data_storage.id,
    db_username    = var.db_username,
    db_password    = var.db_password,
    rds_endpoint   = aws_db_instance.postgres.endpoint,
    db_name        = var.db_name,
    groq_api_key   = var.groq_api_key,
    jwt_secret     = var.jwt_secret,
    email_user     = var.email_user,
    email_pass     = var.email_pass
  })

  tags = {
    Name = "${local.name_prefix}-ec2-backend"
  }
}

resource "aws_eip" "backend" {
  instance = aws_instance.backend.id
  domain   = "vpc"

  tags = {
    Name = "${local.name_prefix}-ec2-eip"
  }
}
