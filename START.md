# Voice3D Summary - 快速開始

## 🚀 啟動三步驟

### 1. 啟動 Ollama
```bash
ollama serve
```

### 2. 啟動後端
```bash
cd backend
venv\Scripts\activate
python -m uvicorn main:app --reload
```
⚠️ **注意**：一定要先 `cd backend` 進入 backend 目錄！

### 3. 啟動前端
```bash
npm run dev
```

## 🌐 打開應用
http://localhost:3001/

---

## ✨ 使用方法

1. 點擊中央錄音按鈕 🎤
2. 說話（5-10秒）
3. 再次點擊停止
4. 等待逐字稿和 AI 摘要
5. 點擊「複製」獲得純文字

---

## 🔧 首次安裝

### 前端
```bash
npm install
```

### 後端
```bash
cd backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
```

### Qwen 模型
```bash
ollama pull qwen2.5:3b
```

---

## ❓ 問題排查

**Backend: Could not import module "main"**  
→ 確保在 `backend` 目錄下執行 `python -m uvicorn main:app --reload`

**Failed to fetch**  
→ 確認後端在運行（http://localhost:8000/health）

**Ollama 錯誤**  
→ 執行 `ollama list` 確認 qwen2.5:3b 已安裝

**錄音無反應**  
→ 允許瀏覽器麥克風權限
