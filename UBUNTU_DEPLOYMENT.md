# Ubuntu 服務器部署指南

本指南將幫助您在 Ubuntu 服務器上部署 Voice3D Summary 應用程式。

## 📋 系統需求

- Ubuntu 20.04 LTS 或更新版本
- 至少 4GB RAM
- 至少 10GB 可用磁盤空間
- sudo 權限

## 🚀 完整部署步驟

### 1️⃣ 更新系統並安裝基礎工具

```bash
# 更新包列表
sudo apt update && sudo apt upgrade -y

# 安裝基礎工具
sudo apt install -y curl wget git build-essential
```

### 2️⃣ 安裝 Node.js 和 npm

```bash
# 安裝 Node.js 20.x (LTS)
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs

# 驗證安裝
node --version  # 應顯示 v20.x.x
npm --version   # 應顯示 10.x.x
```

### 3️⃣ 安裝 Python 3 和 pip

```bash
# 安裝 Python 3.10 及相關工具
sudo apt install -y python3 python3-pip python3-venv python3-dev

# 驗證安裝
python3 --version  # 應顯示 Python 3.10.x 或更高
pip3 --version
```

### 4️⃣ 安裝 FFmpeg（音頻處理所需）

```bash
# 安裝 FFmpeg
sudo apt install -y ffmpeg

# 驗證安裝
ffmpeg -version
```

### 5️⃣ 安裝 Ollama（AI 模型運行環境）

```bash
# 下載並安裝 Ollama
curl -fsSL https://ollama.com/install.sh | sh

# 驗證安裝
ollama --version

# 啟動 Ollama 服務
ollama serve &

# 下載 Qwen AI 模型（約 2GB，需要等待）
ollama pull qwen2.5:3b
```

> **注意**：模型下載可能需要幾分鐘，取決於您的網絡速度。

### 6️⃣ 克隆或上傳項目代碼

**方式 A：使用 Git 克隆**
```bash
cd ~
git clone <您的倉庫地址> VSummary
cd VSummary
```

**方式 B：上傳本地文件**
```bash
# 在您的本地電腦上，使用 scp 上傳
scp -r C:\Users\USER\Downloads\VSummary user@your-server-ip:~/

# 然後在服務器上
cd ~/VSummary
```

### 7️⃣ 安裝前端依賴

```bash
# 在項目根目錄執行
npm install
```

### 8️⃣ 安裝後端依賴

```bash
# 進入 backend 目錄
cd backend

# 創建 Python 虛擬環境
python3 -m venv venv

# 啟動虛擬環境
source venv/bin/activate

# 安裝 Python 依賴
pip install -r requirements.txt

# 創建環境配置文件
cp .env.example .env

# 創建上傳目錄
mkdir -p uploads

# 返回項目根目錄
cd ..
```

### 9️⃣ 配置環境變量（可選）

如需自定義配置，編輯 `backend/.env`：

```bash
nano backend/.env
```

可調整的參數：
```env
OLLAMA_HOST=http://localhost:11434
QWEN_MODEL=qwen2.5:3b          # 可選: 1.5b (較快) / 7b (較準確)
WHISPER_MODEL=base             # 可選: tiny / small / medium
WHISPER_DEVICE=cpu             # GPU 用戶可改為 cuda
WHISPER_COMPUTE_TYPE=int8
UPLOAD_DIR=./uploads
MAX_FILE_SIZE_MB=50
```

## 🎯 啟動應用程式

### 方式 A：使用三個終端窗口

**終端 1 - Ollama 服務**
```bash
ollama serve
```

**終端 2 - 後端服務**
```bash
cd ~/VSummary/backend
source venv/bin/activate
python3 -m uvicorn main:app --host 0.0.0.0 --port 8000
```

**終端 3 - 前端服務**
```bash
cd ~/VSummary
npm run dev
```

### 方式 B：使用啟動腳本（推薦）

創建啟動腳本：

```bash
nano ~/VSummary/start.sh
```

輸入以下內容：

```bash
#!/bin/bash

echo "🚀 啟動 Voice3D Summary..."

# 檢查 Ollama 是否運行
if ! pgrep -x "ollama" > /dev/null; then
    echo "📦 啟動 Ollama..."
    ollama serve > /dev/null 2>&1 &
    sleep 3
fi

# 啟動後端
echo "🐍 啟動後端服務..."
cd ~/VSummary/backend
source venv/bin/activate
python3 -m uvicorn main:app --host 0.0.0.0 --port 8000 > backend.log 2>&1 &
BACKEND_PID=$!

# 啟動前端
echo "⚛️ 啟動前端服務..."
cd ~/VSummary
npm run dev > frontend.log 2>&1 &
FRONTEND_PID=$!

echo "✅ 啟動完成！"
echo "後端 PID: $BACKEND_PID"
echo "前端 PID: $FRONTEND_PID"
echo ""
echo "訪問: http://$(hostname -I | awk '{print $1}'):3000"
echo ""
echo "停止服務: kill $BACKEND_PID $FRONTEND_PID"
```

賦予執行權限並運行：

```bash
chmod +x ~/VSummary/start.sh
~/VSummary/start.sh
```

## 🔧 生產環境部署

### 使用 PM2 管理進程

```bash
# 安裝 PM2
sudo npm install -g pm2

# 構建前端生產版本
cd ~/VSummary
npm run build

# 創建 PM2 配置文件
nano ecosystem.config.js
```

輸入以下內容：

```javascript
module.exports = {
  apps: [
    {
      name: 'vsummary-backend',
      script: 'venv/bin/python3',
      args: '-m uvicorn main:app --host 0.0.0.0 --port 8000',
      cwd: '/home/YOUR_USERNAME/VSummary/backend',
      interpreter: 'none',
      env: {
        PYTHONUNBUFFERED: '1'
      }
    },
    {
      name: 'vsummary-frontend',
      script: 'npm',
      args: 'start',
      cwd: '/home/YOUR_USERNAME/VSummary',
      env: {
        PORT: 3000
      }
    }
  ]
}
```

啟動服務：

```bash
# 啟動所有服務
pm2 start ecosystem.config.js

# 設置開機自啟
pm2 startup
pm2 save

# 常用命令
pm2 status          # 查看狀態
pm2 logs            # 查看日誌
pm2 restart all     # 重啟所有服務
pm2 stop all        # 停止所有服務
```

### 配置 Nginx 反向代理（可選）

```bash
# 安裝 Nginx
sudo apt install -y nginx

# 創建配置文件
sudo nano /etc/nginx/sites-available/vsummary
```

輸入以下內容：

```nginx
server {
    listen 80;
    server_name your-domain.com;  # 改為您的域名或 IP

    # 前端
    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }

    # 後端 API
    location /api/ {
        proxy_pass http://localhost:8000/;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        
        # 增加超時時間（AI 處理可能需要較長時間）
        proxy_read_timeout 300s;
        proxy_connect_timeout 300s;
        
        # 增加請求體大小限制（音頻文件上傳）
        client_max_body_size 50M;
    }
}
```

啟用配置：

```bash
# 創建符號鏈接
sudo ln -s /etc/nginx/sites-available/vsummary /etc/nginx/sites-enabled/

# 測試配置
sudo nginx -t

# 重啟 Nginx
sudo systemctl restart nginx

# 設置開機自啟
sudo systemctl enable nginx
```

### 配置防火牆

```bash
# 允許必要的端口
sudo ufw allow 22      # SSH
sudo ufw allow 80      # HTTP
sudo ufw allow 443     # HTTPS (如果使用)
sudo ufw allow 3000    # 前端（如果直接訪問）
sudo ufw allow 8000    # 後端（如果直接訪問）

# 啟用防火牆
sudo ufw enable

# 查看狀態
sudo ufw status
```

## ✅ 驗證部署

### 檢查服務狀態

```bash
# 檢查 Ollama
ollama list

# 檢查後端健康狀態
curl http://localhost:8000/health

# 如果使用 PM2
pm2 status
```

### 訪問應用

- **開發模式**: `http://your-server-ip:3000`
- **使用 Nginx**: `http://your-domain.com`

## 🐛 故障排查

### 常見問題

**1. Ollama 連接失敗**
```bash
# 檢查 Ollama 是否運行
ps aux | grep ollama

# 重啟 Ollama
pkill ollama
ollama serve &
```

**2. 後端啟動失敗**
```bash
# 檢查 Python 依賴
cd ~/VSummary/backend
source venv/bin/activate
pip list

# 查看錯誤日誌
tail -f backend.log
```

**3. 前端構建失敗**
```bash
# 清除緩存重新安裝
cd ~/VSummary
rm -rf node_modules package-lock.json
npm install
```

**4. 內存不足**
```bash
# 查看內存使用
free -h

# 創建交換空間（如果需要）
sudo fallocate -l 2G /swapfile
sudo chmod 600 /swapfile
sudo mkswap /swapfile
sudo swapon /swapfile
echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
```

**5. 端口被占用**
```bash
# 查找占用端口的進程
sudo lsof -i :3000
sudo lsof -i :8000

# 終止進程（替換 PID）
kill -9 <PID>
```

## 📊 監控和維護

### 查看日誌

```bash
# PM2 日誌
pm2 logs

# 系統日誌
journalctl -u nginx -f

# 磁盤空間
df -h

# 內存使用
htop
```

### 定期維護

```bash
# 清理上傳的臨時文件（每週執行）
find ~/VSummary/backend/uploads -type f -mtime +7 -delete

# 更新系統
sudo apt update && sudo apt upgrade -y

# 更新 Ollama
ollama pull qwen2.5:3b
```

## 🔐 安全建議

1. **使用 HTTPS**：安裝 Let's Encrypt SSL 證書
   ```bash
   sudo apt install -y certbot python3-certbot-nginx
   sudo certbot --nginx -d your-domain.com
   ```

2. **限制訪問**：配置防火牆規則，只允許必要的 IP 訪問

3. **定期備份**：設置定期備份腳本

4. **更新依賴**：定期更新 npm 和 pip 包

## 📞 支持

遇到問題？檢查以下資源：
- [完整文檔](START.md)
- [部署指南](DEPLOYMENT.md)
- [README](README.md)

---

🎉 **部署完成！** 享受您的 AI 語音摘要服務！
