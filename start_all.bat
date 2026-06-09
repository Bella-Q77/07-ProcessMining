@echo off
chcp 65001 >nul
title 财务单据流程挖掘系统 - 启动器

set SCRIPT_DIR=%~dp0
set BACKEND_DIR=%SCRIPT_DIR%backend
set FRONTEND_DIR=%SCRIPT_DIR%frontend

echo ========================================
echo   财务单据流程挖掘系统
echo   一键启动脚本
echo ========================================
echo.

echo [1/4] 检查运行环境...
echo.

echo 检查 Python 环境...
python --version >nul 2>&1
if errorlevel 1 (
    echo [错误] 未找到 Python！
    echo 请先安装 Python 3.9 或更高版本
    echo 下载地址: https://www.python.org/downloads/
    echo.
    pause
    exit /b 1
)
for /f "tokens=2" %%i in ('python --version 2^>^&1') do set PYTHON_VERSION=%%i
echo [OK] Python 版本: %PYTHON_VERSION%

echo.
echo 检查 Node.js 环境...
node --version >nul 2>&1
if errorlevel 1 (
    echo [错误] 未找到 Node.js！
    echo 请先安装 Node.js 18 或更高版本
    echo 下载地址: https://nodejs.org/
    echo.
    pause
    exit /b 1
)
for /f "tokens=*" %%i in ('node --version 2^>^&1') do set NODE_VERSION=%%i
echo [OK] Node.js 版本: %NODE_VERSION%

echo.
echo ========================================
echo [2/4] 启动后端服务...
echo ========================================
echo.

echo 正在启动后端服务 (Flask, 端口 5000)...
start "财务单据流程挖掘系统 - 后端服务" cmd /k "cd /d "%BACKEND_DIR%" && python app.py"

echo [OK] 后端服务已启动
echo      服务地址: http://localhost:5000
echo.

echo ========================================
echo [3/4] 启动前端服务...
echo ========================================
echo.

echo 正在启动前端服务 (Vite, 端口 3000)...
start "财务单据流程挖掘系统 - 前端服务" cmd /k "cd /d "%FRONTEND_DIR%" && npm run dev"

echo [OK] 前端服务已启动
echo      服务地址: http://localhost:3000
echo.

echo ========================================
echo [4/4] 等待服务启动并打开浏览器...
echo ========================================
echo.

echo 正在等待服务初始化 (约 5 秒)...
timeout /t 5 /nobreak >nul

echo.
echo 正在打开浏览器访问应用...
start http://localhost:3000

echo.
echo ========================================
echo   启动完成！
echo ========================================
echo.
echo 服务信息：
echo   - 后端 API: http://localhost:5000
echo   - 前端界面: http://localhost:3000
echo.
echo 注意事项：
echo   1. 请勿关闭后端和前端的命令窗口
echo   2. 如需停止服务，请在对应窗口按 Ctrl+C
echo   3. 首次访问请等待页面完全加载
echo.
echo 按任意键关闭此启动器窗口...
pause >nul
