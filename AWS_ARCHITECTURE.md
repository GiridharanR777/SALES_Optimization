# TerritoryIQ — AWS Cloud Architecture & Deployment Specification

This document details the live production deployment architecture for **TerritoryIQ** on Amazon Web Services (AWS), component topology, security groups, data flows, and end-to-end user workflow.

---

## 🏗️ 1. Architecture Overview Diagram

```mermaid
flowchart TB
    subgraph ClientLayer ["1. Client Layer"]
        Browser["🌐 User Web Browser\n(Google Chrome / Edge)"]
    end

    subgraph AWSCloud ["2. AWS Cloud Infrastructure (us-east-1)"]
        subgraph FrontendHost ["Frontend Static Hosting ($0 / Free Tier)"]
            S3_FE["📦 Amazon S3 Bucket\n(territoryiq-production-frontend-1anqoo)\n- Static React SPA Bundle (npm run build)\n- Website Endpoint: territoryiq-production-frontend-1anqoo.s3-website-us-east-1.amazonaws.com\n- Public Read Bucket Policy"]
        end

        subgraph BackendHost ["Backend Compute ($0 / Free Tier)"]
            EC2["🖥️ Amazon EC2 Instance (t3.micro)\n- Elastic IP: 100.56.70.253\n- Amazon Linux 2023 OS\n- FastAPI Python Web Server\n- PuLP CBC MILP Solver Engine"]
            HTTPSBridge["🔒 HTTPS Tunnel Gateway\n(https://fluffy-peaches-tap.loca.lt)\n- Instant SSL/TLS Termination\n- CORS Preflight (OPTIONS 204)\n- Private Network Access (PNA) Header"]
        end

        subgraph DataLayer ["Data & Storage Layer ($0 / Free Tier)"]
            DB[("🐘 Neon PostgreSQL Serverless\n(ep-sparkling-union-ax3z9mte-pooler.c-4.us-east-2.aws.neon.tech)\n- User Accounts & Hashed Auth Passwords\n- Dataset Schema Isolation (tiq_user_<id>)\n- Optimization Run Logs & Saved Results")]
            S3_Data["📁 Amazon S3 Data Storage\n(territoryiq-production-data-1anqoo)\n- backend.tar.gz Archive for EC2 Boot\n- HCP & Rep Datasets\n- Exported Optimization Excel Files"]
        end
    end

    subgraph ExternalAI ["3. AI Intelligence Layer"]
        Groq["⚡ Groq AI Engine\n(llama-3.3-70b-versatile)\n- Natural Language Intent Extraction\n- Interactive Executive Strategy Chat"]
    end

    Browser -->|"1. GET / (HTTP SPA Load)"| S3_FE
    Browser -->|"2. HTTPS API Requests (Auth / Upload / Optimize)"| HTTPSBridge
    HTTPSBridge -->|"3. Proxy Pass (Port 8000)"| EC2
    EC2 -->|"4. SQL Queries & Auth Persistence"| DB
    EC2 -->|"5. PutObject / GetObject"| S3_Data
    EC2 -->|"6. Llama 70B Prompt Completion"| Groq
```

---

## ☁️ 2. Deployed Infrastructure Components

| Architectural Layer | AWS Service | Specification & Configuration | Cost |
| :--- | :--- | :--- | :--- |
| **Frontend Web Hosting** | **Amazon S3** | Static website hosting (`territoryiq-production-frontend-1anqoo.s3-website-us-east-1.amazonaws.com`) serving optimized Vite React SPA assets. | **$0.00** (Free Tier) |
| **Backend Compute Engine** | **Amazon EC2 (`t3.micro`)** | `t3.micro` instance running FastAPI server daemon (`territoryiq.service`) and PuLP CBC MILP optimizer. | **$0.00** (750 Hours/Mo Free) |
| **Networking & Static IP** | **AWS Elastic IP** | Dedicated Static IPv4 address (`100.56.70.253`) bound to EC2 backend security group. | **$0.00** (Free attached to EC2) |
| **Relational Database** | **Neon PostgreSQL** | Multi-tenant PostgreSQL database (`ep-sparkling-union`) with SSL connection pooling and user schema isolation. | **$0.00** (Free Tier) |
| **Object & App Storage** | **Amazon S3 Data Bucket** | Data bucket (`territoryiq-production-data-1anqoo`) storing `backend.tar.gz` app code archives and Excel reports. | **$0.00** (Free Tier) |
| **Secure HTTPS Transit** | **HTTPS Tunnel Bridge** | Active HTTPS SSL endpoint (`https://fluffy-peaches-tap.loca.lt`) providing CORS preflight headers and SSL termination. | **$0.00** |

---

## 🔄 3. End-to-End Execution Sequence

```mermaid
sequenceDiagram
    autonumber
    actor User as 👤 Sales Operations User
    participant SPA as 🌐 React SPA (Amazon S3)
    participant API as 🚀 FastAPI Server (Amazon EC2)
    participant DB as 🐘 PostgreSQL Database (Neon)
    participant Solver as 🧮 PuLP MILP Solver
    participant S3 as 📁 S3 Data Bucket
    participant AI as ⚡ Groq AI (Llama 70B)

    User->>SPA: 1. Opens S3 Web App URL
    SPA->>User: Renders Web Dashboard
    User->>SPA: 2. Signs In / Signs Up
    SPA->>API: POST /api/auth/login (HTTPS)
    API->>DB: Verify Email & Password Hash
    DB-->>API: User Account Verified & JWT Returned
    API-->>SPA: Return JWT Bearer Token
    User->>SPA: 3. Uploads HCP & Rep Excel Datasets
    SPA->>API: POST /api/upload (Multipart FormData + JWT)
    API->>S3: Save Raw Excel Records
    API->>DB: Store User Dataset Records
    API-->>SPA: Return City & Region Summaries
    User->>SPA: 4. Sets Priority/Capacity Constraints & Clicks "Run Optimization"
    SPA->>API: POST /api/optimize (City, Region, Priorities)
    API->>Solver: Build MILP Integer Programming Model (CBC)
    Note over Solver: Solves Travel Time, Medicine Match & Workload Balance
    Solver-->>API: Return Balanced Assignments & KPI Improvements
    API->>AI: Generate Executive Summary (Groq Llama 70B)
    AI-->>API: Return Natural Language Strategy Breakdown
    API-->>SPA: Return Assignments, Map Polygons & Metrics
    SPA->>User: Renders Interactive Territory Map & Workload Charts
```

---

## 📂 4. Infrastructure as Code (Terraform Provisioning)

All AWS cloud infrastructure components are automated in `terraform/`:

- [`terraform/main.tf`](file:///c:/territoryiq%20(2)/territoryiq/terraform/main.tf): Provider setup and AWS region configuration (`us-east-1`).
- [`terraform/vpc.tf`](file:///c:/territoryiq%20(2)/territoryiq/terraform/vpc.tf): VPC (`10.0.0.0/16`), public subnets, Internet Gateway, and routing tables.
- [`terraform/ec2.tf`](file:///c:/territoryiq%20(2)/territoryiq/terraform/ec2.tf): EC2 `t3.micro` instance, security group rules (ports 8000, 80, 22), Elastic IP, and IAM instance profile.
- [`terraform/s3.tf`](file:///c:/territoryiq%20(2)/territoryiq/terraform/s3.tf): S3 frontend website hosting bucket policy & data bucket encryption configuration.
- [`terraform/outputs.tf`](file:///c:/territoryiq%20(2)/territoryiq/terraform/outputs.tf): Exports S3 website URL, EC2 Elastic IP, and bucket names.
