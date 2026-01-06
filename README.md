# Voice3D Summary

🎤 語音轉文字 + AI 摘要的 Web 應用

## 🚀 啟動（三步驟）

1. **Ollama**: `ollama serve`
2. **後端**: `cd backend && venv\Scripts\activate && python -m uvicorn main:app --reload`
3. **前端**: `npm run dev`

**打開**: http://localhost:3001/

詳細說明請看 [START.md](START.md)

---

## 💡 功能

- 🎤 瀏覽器錄音（支援 iPhone）
- 📝 Whisper AI 逐字稿
- ✨ Qwen AI 摘要（Markdown 格式）
- 📋 一鍵複製純文字
- 🔒 完全本地運行，無 API 費用

## 🛠️ 技術

**前端**: Next.js + TypeScript + React  
**後端**: FastAPI + faster-whisper + Ollama + Qwen2.5  
**相容**: iOS Safari ✓

## 📦 首次安裝

```bash
# 前端
npm install

# 後端
cd backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt

# AI 模型
ollama pull qwen2.5:3b
```

## 🎯 使用

1. 點中央按鈕開始錄音
2. 說話 5-10 秒
3. 再次點擊停止
4. 查看逐字稿和摘要
5. 點「複製」得到純文字

## � iPhone 測試

需要 HTTPS 環境。使用 ngrok:
```bash
ngrok http 3001
```

## ⚙️ 設定

修改 `backend/.env`:
```env
QWEN_MODEL=qwen2.5:3b    # 或 1.5b (快) / 7b (準)
WHISPER_MODEL=base       # 或 tiny / small / medium
```

## 🐛 問題排查

| 問題 | 解決 |
|------|------|
| Failed to fetch | 確認後端運行: http://localhost:8000/health |
| Ollama 錯誤 | `ollama list` 確認模型已安裝 |
| 錄音無反應 | 允許麥克風權限 |

## 📄 授權

MIT License

---

Made with ❤️ | [完整文檔](START.md) | [部署指南](DEPLOYMENT.md)
