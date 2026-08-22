# TerritoryIQ — AWS Infrastructure Deployment Guide (Terraform)

This guide provides step-by-step instructions for deploying **TerritoryIQ** to AWS using Terraform and Docker.

---

## 🏗️ Architecture Summary

```
User Browser ──► CloudFront (CDN) ──┬──► S3 Bucket (React Frontend)
                                   └──► AWS App Runner (/api/* FastAPI) ──┬──► RDS PostgreSQL
                                                                        └──► S3 Bucket (Excel Files)
```

---

## 📋 Prerequisites

Before starting, ensure you have installed and configured:

1. **AWS CLI** (`aws configure` with appropriate credentials & region)
2. **Terraform** (`v1.5.0+`)
3. **Docker Desktop** (running locally)
4. **Node.js & npm** (`v18+`)

---

## 🚀 Deployment Steps

### Step 1: Configure Terraform Variables

1. Navigate to the `terraform/` folder:
   ```bash
   cd terraform
   ```
2. Copy the example variable file:
   ```bash
   cp terraform.tfvars.example terraform.tfvars
   ```
3. Edit `terraform.tfvars` and set your secure database password, Groq API key, and JWT secret.

---

### Step 2: Provision AWS ECR, S3, RDS, & Network Resources

1. Initialize Terraform plugins:
   ```bash
   terraform init
   ```
2. Plan the deployment to verify resources:
   ```bash
   terraform plan
   ```
3. Apply the initial infrastructure (this creates the ECR repository, S3 buckets, VPC, and RDS instance):
   ```bash
   terraform apply -target=aws_ecr_repository.backend -target=aws_s3_bucket.frontend -target=aws_s3_bucket.data_storage -target=aws_db_instance.postgres
   ```

---

### Step 3: Build & Push Backend Container Image to AWS ECR

1. Log in to AWS ECR:
   ```bash
   aws ecr get-login-password --region us-east-1 | docker login --username AWS --password-stdin $(terraform output -raw ecr_repository_url)
   ```
2. Build the Docker image from the `backend/` folder:
   ```bash
   cd ../backend
   docker build -t territoryiq-backend .
   ```
3. Tag and push the image to AWS ECR:
   ```bash
   docker tag territoryiq-backend:latest $(cd ../terraform && terraform output -raw ecr_repository_url):latest
   docker push $(cd ../terraform && terraform output -raw ecr_repository_url):latest
   ```

---

### Step 4: Apply Full Infrastructure (App Runner & CloudFront)

1. Return to the `terraform/` folder:
   ```bash
   cd ../terraform
   ```
2. Run `terraform apply` to create the **AWS App Runner** service and **CloudFront** CDN distribution:
   ```bash
   terraform apply
   ```

---

### Step 5: Build & Deploy React Frontend to S3

1. Return to the project root and build the production bundle:
   ```bash
   cd ..
   npm run build
   ```
2. Sync the `dist/` directory to the frontend S3 bucket:
   ```bash
   aws s3 sync dist/ s3://$(cd terraform && terraform output -raw s3_frontend_bucket_name) --delete
   ```
3. Invalidate CloudFront cache to serve the new static assets immediately:
   ```bash
   aws cloudfront create-invalidation --distribution-id $(cd terraform && terraform output -raw cloudfront_domain_name) --paths "/*"
   ```

---

## 🔗 Environment Variables Reference

AWS App Runner is automatically populated with the following environment variables via Terraform:

| Variable | Description | Source |
| :--- | :--- | :--- |
| `DATABASE_URL` | PostgreSQL connection string | Formatted from RDS output |
| `CORS_ORIGINS` | Allowed CORS origins | Set to CloudFront domain URL |
| `GROQ_API_KEY` | Groq API Key | From `terraform.tfvars` |
| `JWT_SECRET` | Secret key for JWT auth | From `terraform.tfvars` |
| `S3_BUCKET_NAME` | Bucket for Excel file storage | S3 data bucket output |

---

## 🧹 Teardown / Cleanup

To delete all provisioned AWS resources and avoid unnecessary charges:

```bash
cd terraform
terraform destroy
```
