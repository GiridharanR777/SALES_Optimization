#!/bin/bash
exec > >(tee /var/log/user-data.log|logger -t user-data -s 2>/dev/console) 2>&1
echo "Starting TerritoryIQ EC2 Initialization..."

dnf install -y python3 python3-pip gcc git tar aws-cli

mkdir -p /opt/territoryiq
cd /opt/territoryiq

aws s3 cp s3://${s3_bucket_name}/backend.tar.gz /opt/territoryiq/backend.tar.gz --region us-east-1
tar -xzf /opt/territoryiq/backend.tar.gz -C /opt/territoryiq

python3 -m pip install --upgrade pip
python3 -m pip install --no-cache-dir eval_type_backport pandas fastapi uvicorn pulp sqlalchemy psycopg2-binary psycopg[binary] groq pyjwt openpyxl requests pydantic python-dotenv python-multipart

cat << 'ENVEOF' > /opt/territoryiq/.env
DATABASE_URL=postgresql://${db_username}:${db_password}@${rds_endpoint}/${db_name}
CORS_ORIGINS=*
GROQ_API_KEY=${groq_api_key}
GROQ_MODEL=groq/compound
JWT_SECRET=${jwt_secret}
S3_BUCKET_NAME=${s3_bucket_name}
EMAIL_USER=${email_user}
EMAIL_PASS=${email_pass}
ENVEOF

cat << 'SERVICEEOF' > /etc/systemd/system/territoryiq.service
[Unit]
Description=TerritoryIQ FastAPI Service
After=network.target

[Service]
User=root
WorkingDirectory=/opt/territoryiq
EnvironmentFile=/opt/territoryiq/.env
ExecStart=/usr/bin/python3 -m uvicorn app.main:app --host 0.0.0.0 --port 8000
Restart=always
RestartSec=5

[Install]
WantedBy=multi-user.target
SERVICEEOF

curl -L --output /usr/bin/cloudflared https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64
chmod +x /usr/bin/cloudflared

cat << 'TUNNELSCRIPTEOF' > /opt/territoryiq/tunnel_monitor.sh
#!/bin/bash
/usr/bin/cloudflared tunnel --url http://127.0.0.1:8000 2>&1 | while read -r line; do
  echo "$line" >> /var/log/cloudflared.log
  if echo "$line" | grep -q "trycloudflare.com"; then
    URL=$(echo "$line" | grep -oE 'https://[a-zA-Z0-9-]+\.trycloudflare\.com')
    if [ -n "$URL" ]; then
      echo "$URL" > /opt/territoryiq/tunnel_url.txt
      aws s3 cp /opt/territoryiq/tunnel_url.txt s3://${s3_bucket_name}/tunnel_url.txt --region us-east-1
    fi
  fi
done
TUNNELSCRIPTEOF
chmod +x /opt/territoryiq/tunnel_monitor.sh

cat << 'TUNNELEOF' > /etc/systemd/system/cloudflared.service
[Unit]
Description=Cloudflare Tunnel Daemon
After=network.target territoryiq.service

[Service]
User=root
WorkingDirectory=/opt/territoryiq
ExecStart=/opt/territoryiq/tunnel_monitor.sh
Restart=always
RestartSec=5

[Install]
WantedBy=multi-user.target
TUNNELEOF

systemctl daemon-reload
systemctl enable --now territoryiq
systemctl enable --now cloudflared
echo "TerritoryIQ EC2 Service & 24/7 Cloudflare Tunnel Daemon Initialization Complete!"
