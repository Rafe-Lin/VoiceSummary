@echo off
echo ========================================
echo    Voice3D Summary - 啟動腳本
echo ========================================
echo.

REM 檢查 Ollama 是否運行
echo [1/4] 檢查 Ollama...
tasklist /FI "IMAGENAME eq ollama.exe" 2>NUL | find /I /N "ollama.exe">NUL
if "%ERRORLEVEL%"=="0" (
    echo ✓ Ollama 已在運行
) else (
    echo ! Ollama 未運行，請先執行: ollama serve
    echo.
    pause
    exit /b 1
)

REM 檢查必要的模型
echo [2/4] 檢查 Qwen 模型...
ollama list | find /I "qwen2.5:3b" >NUL
if "%ERRORLEVEL%"=="0" (
    echo ✓ Qwen 模型已安裝
) else (
    echo ! 未找到 Qwen 模型
    echo 正在下載模型 (這可能需要幾分鐘)...
    ollama pull qwen2.5:3b
)

echo.
echo [3/4] 啟動後端服務器...
start "Voice3D Backend" cmd /k "cd backend && venv\Scripts\activate && python -m uvicorn main:app --reload --port 8000"
timeout /t 3 >nul

echo [4/4] 啟動前端服務器...
start "Voice3D Frontend" cmd /k "npm run dev"
timeout /t 3 >nul

echo.
echo ========================================
echo    服務器啟動完成！
echo ========================================
echo.
echo 前端: http://localhost:3000 (或 3001 如果 3000 被佔用)
echo 後端: http://localhost:8000
echo API 文檔: http://localhost:8000/docs
echo.
echo 按任意鍵在瀏覽器中打開應用...
pause >nul

start http://localhost:3000

echo.
echo 要停止服務器，請關閉命令視窗
echo.
