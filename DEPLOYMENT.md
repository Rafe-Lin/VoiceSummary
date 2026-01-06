# Deployment Guide - Ubuntu Server

Complete guide for deploying Voice3D Summary to an Ubuntu server with HTTPS support.

## Prerequisites

- Ubuntu 20.04+ server with root/sudo access
- Domain name pointed to your server IP
- At least 4GB RAM (8GB recommended for Qwen 3b model)
- 20GB free disk space

## 1. System Preparation

```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install required packages
sudo apt install -y python3-pip python3-venv nginx certbot python3-certbot-nginx curl git nodejs npm

# Install Ollama
curl -fsSL https://ollama.ai/install.sh | sh

# Verify Ollama installation
ollama --version
```

## 2. Install Node.js LTS (if not latest)

```bash
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs
node --version
npm --version
```

## 3. Clone or Upload Your Project

```bash
# Assuming you upload the project to /var/www/voice3d-summary
sudo mkdir -p /var/www/voice3d-summary
cd /var/www/voice3d-summary

# Upload your files via SCP, Git, or FTP
# Example with git:
# git clone your-repo-url .
```

## 4. Setup Backend

```bash
cd /var/www/voice3d-summary/backend

# Create virtual environment
python3 -m venv venv
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Create .env file
cp .env.example .env
nano .env  # Edit if needed

# Create uploads directory
mkdir -p uploads
```

## 5. Pull Qwen Model

```bash
# Pull the Qwen model (this will take a few minutes)
ollama pull qwen2.5:3b

# Verify model is available
ollama list
```

## 6. Setup Frontend

```bash
cd /var/www/voice3d-summary

# Install dependencies
npm install

# Create environment file
nano .env.local
```

Add to `.env.local`:
```env
NEXT_PUBLIC_API_URL=https://yourdomain.com/api
```

```bash
# Build for production
npm run build
```

## 7. Create Systemd Services

### Backend Service

```bash
sudo nano /etc/systemd/system/voice3d-backend.service
```

Add:
```ini
[Unit]
Description=Voice3D Summary Backend
After=network.target ollama.service

[Service]
Type=simple
User=www-data
WorkingDirectory=/var/www/voice3d-summary/backend
Environment="PATH=/var/www/voice3d-summary/backend/venv/bin"
ExecStart=/var/www/voice3d-summary/backend/venv/bin/uvicorn main:app --host 127.0.0.1 --port 8000
Restart=always
RestartSec=10

[Install]
WantedBy=multi-user.target
```

### Frontend Service (using PM2 or systemd)

**Option A: Using systemd**

```bash
sudo nano /etc/systemd/system/voice3d-frontend.service
```

Add:
```ini
[Unit]
Description=Voice3D Summary Frontend
After=network.target

[Service]
Type=simple
User=www-data
WorkingDirectory=/var/www/voice3d-summary
Environment="PATH=/usr/bin:/usr/local/bin"
Environment="NODE_ENV=production"
ExecStart=/usr/bin/npm start
Restart=always
RestartSec=10

[Install]
WantedBy=multi-user.target
```

**Option B: Using PM2 (Recommended)**

```bash
# Install PM2 globally
sudo npm install -g pm2

# Start Next.js with PM2
cd /var/www/voice3d-summary
pm2 start npm --name "voice3d-frontend" -- start

# Save PM2 configuration
pm2 save

# Enable PM2 startup on boot
pm2 startup systemd
# Run the command it outputs
```

## 8. Configure Nginx with HTTPS

```bash
sudo nano /etc/nginx/sites-available/voice3d-summary
```

Add:
```nginx
# HTTP - Redirect to HTTPS
server {
    listen 80;
    listen [::]:80;
    server_name yourdomain.com www.yourdomain.com;
    
    return 301 https://$server_name$request_uri;
}

# HTTPS
server {
    listen 443 ssl http2;
    listen [::]:443 ssl http2;
    server_name yourdomain.com www.yourdomain.com;
    
    # SSL certificates (will be configured by certbot)
    ssl_certificate /etc/letsencrypt/live/yourdomain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/yourdomain.com/privkey.pem;
    include /etc/letsencrypt/options-ssl-nginx.conf;
    ssl_dhparam /etc/letsencrypt/ssl-dhparams.pem;
    
    # Frontend - Next.js
    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
    
    # Backend API
    location /api/ {
        rewrite ^/api/(.*) /api/$1 break;
        proxy_pass http://localhost:8000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        
        # Increase timeouts for AI processing
        proxy_connect_timeout 300s;
        proxy_send_timeout 300s;
        proxy_read_timeout 300s;
        
        # Increase max upload size
        client_max_body_size 50M;
    }
}
```

```bash
# Enable the site
sudo ln -s /etc/nginx/sites-available/voice3d-summary /etc/nginx/sites-enabled/

# Remove default site
sudo rm /etc/nginx/sites-enabled/default

# Test configuration
sudo nginx -t
```

## 9. Obtain SSL Certificate

First, temporarily update nginx config to work without SSL:

```bash
sudo nano /etc/nginx/sites-available/voice3d-summary
```

Comment out the HTTPS server block, keep only HTTP. Then:

```bash
sudo systemctl reload nginx

# Obtain certificate
sudo certbot --nginx -d yourdomain.com -d www.yourdomain.com

# Follow the prompts
# Certbot will automatically configure nginx
```

After obtaining the certificate, update your nginx config with the full HTTPS configuration above.

```bash
sudo nginx -t
sudo systemctl reload nginx
```

## 10. Start Services

```bash
# Start Ollama (if not already running)
sudo systemctl enable ollama
sudo systemctl start ollama

# Start backend
sudo systemctl enable voice3d-backend
sudo systemctl start voice3d-backend

# Start frontend (if using systemd)
sudo systemctl enable voice3d-frontend
sudo systemctl start voice3d-frontend

# Or if using PM2, it's already started
pm2 status

# Check status
sudo systemctl status voice3d-backend
sudo systemctl status voice3d-frontend  # or pm2 status
sudo systemctl status ollama
```

## 11. Firewall Configuration

```bash
# Allow HTTP, HTTPS, and SSH
sudo ufw allow 22/tcp
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw enable
sudo ufw status
```

## 12. Verification

```bash
# Test backend health
curl http://localhost:8000/health

# Test Ollama
ollama list

# Check logs
sudo journalctl -u voice3d-backend -f
sudo journalctl -u voice3d-frontend -f  # or pm2 logs voice3d-frontend
```

Visit `https://yourdomain.com` in your browser!

## Performance Tuning

### For CPU Optimization

Edit `backend/.env`:
```env
# Use INT8 quantization for faster CPU inference
WHISPER_COMPUTE_TYPE=int8

# Use smaller Whisper model
WHISPER_MODEL=tiny

# Use smaller Qwen model
QWEN_MODEL=qwen2.5:1.5b
```

### Nginx Caching

Add to nginx config inside `server` block:
```nginx
# Cache static assets
location /_next/static {
    proxy_cache_valid 200 60m;
    proxy_pass http://localhost:3000;
}
```

## Maintenance

### Update Application

```bash
cd /var/www/voice3d-summary

# Pull updates
git pull  # or upload new files

# Update frontend
npm install
npm run build
pm2 restart voice3d-frontend  # or sudo systemctl restart voice3d-frontend

# Update backend
cd backend
source venv/bin/activate
pip install -r requirements.txt
sudo systemctl restart voice3d-backend
```

### Monitor Resources

```bash
# Check CPU/RAM usage
htop

# Check disk space
df -h

# Check service logs
pm2 logs voice3d-frontend
sudo journalctl -u voice3d-backend --since "1 hour ago"
```

### Backup

```bash
# Backup uploaded files (if you keep them)
tar -czf backup-uploads-$(date +%Y%m%d).tar.gz /var/www/voice3d-summary/backend/uploads

# Backup nginx config
sudo cp /etc/nginx/sites-available/voice3d-summary ~/backup-nginx.conf
```

## Troubleshooting

### Backend not starting
```bash
# Check logs
sudo journalctl -u voice3d-backend -n 50

# Test manually
cd /var/www/voice3d-summary/backend
source venv/bin/activate
python -m uvicorn main:app --host 127.0.0.1 --port 8000
```

### Ollama issues
```bash
# Restart Ollama
sudo systemctl restart ollama

# Check status
sudo systemctl status ollama

# Pull model again
ollama pull qwen2.5:3b
```

### SSL certificate renewal

Certbot should auto-renew. Test renewal:
```bash
sudo certbot renew --dry-run
```

### 502 Bad Gateway
- Check if backend is running: `sudo systemctl status voice3d-backend`
- Check if frontend is running: `pm2 status` or `sudo systemctl status voice3d-frontend`
- Check nginx error logs: `sudo tail -f /var/log/nginx/error.log`

---

🎉 Your Voice3D Summary application is now live with HTTPS!
