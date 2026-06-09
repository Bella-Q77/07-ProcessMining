@echo off
chcp 65001 >nul
title 财务单据流程挖掘系统 - 启动器

echo ========================================
echo  财务单据流程挖掘系统
echo  Process Mining System
echo ========================================
echo.

set SCRIPT_DIR=%~dp0
set BACKEND_DIR=%SCRIPT_DIR%backend
set FRONTEND_DIR=%SCRIPT_DIR%frontend

echo [步骤 1/4] 检查运行环境...
echo.

set PYTHON_OK=0
set NODE_OK=0

python --version >nul 2>&1
if errorlevel 1 (
    echo [错误] 未找到Python！
    echo 请先安装Python 3.9或更高版本
    echo 下载地址: https://www.python.org/downloads/
    echo.
    pause
    exit /b 1
) else (
    for /f "tokens=*" %%i in ('python --version') do echo [OK] %%i
    set PYTHON_OK=1
)

node --version >nul 2>&1
if errorlevel 1 (
    echo [错误] 未找到Node.js！
    echo 请先安装Node.js 18或更高版本
    echo 下载地址: https://nodejs.org/
    echo.
    pause
    exit /b 1
) else (
    for /f "tokens=*" %%i in ('node --version') do echo [OK] Node.js %%i
    set NODE_OK=1
)

echo.
echo [步骤 2/4] 检查依赖...
echo.

set USE_VENV=0
if exist "%BACKEND_DIR%\venv" (
    echo [OK] 后端虚拟环境已存在
    set USE_VENV=1
) else (
    echo [提示] 未找到虚拟环境，将尝试使用全局Python
    echo [确认] 检查后端依赖...
    pip show flask >nul 2>&1
    if errorlevel 1 (
        echo [警告] 后端依赖未安装！
        echo 请运行 install.bat 安装依赖
        echo.
        pause
        exit /b 1
    ) else (
        echo [OK] 后端依赖已安装
    )
)

if not exist "%FRONTEND_DIR%\node_modules" (
    echo [警告] 未找到前端依赖包
    echo 正在自动安装依赖...
    cd /d "%FRONTEND_DIR%"
    call npm install
    if errorlevel 1 (
        echo [错误] 前端依赖安装失败
        echo 请手动执行: npm install
        pause
        exit /b 1
    )
) else (
    echo [OK] 前端依赖已存在
)

echo.
echo [步骤 3/4] 启动服务...
echo.

echo 启动后端服务 (端口: 5000)...
cd /d "%BACKEND_DIR%"

if %USE_VENV% equ 1 (
    start "后端服务 - 财务单据流程挖掘系统" cmd /k "title 后端服务 && call venv\Scripts\activate.bat && python app.py"
) else (
    start "后端服务 - 财务单据流程挖掘系统" cmd /k "title 后端服务 && python app.py"
)

echo 启动前端服务 (端口: 3000)...
cd /d "%FRONTEND_DIR%"
start "前端服务 - 财务单据流程挖掘系统" cmd /k "title 前端服务 && npm run dev"

echo.
echo [步骤 4/4] 等待服务启动...
echo.

set /a count=0
set MAX_WAIT=60
set BACKEND_READY=0
set FRONTEND_READY=0

:check_services
if %count% geq %MAX_WAIT% (
    echo.
    echo [提示] 等待超时，可能服务正在后台启动
    echo 请稍后手动访问: http://localhost:3000
    goto :open_browser
)

timeout /t 2 /nobreak >nul

if %BACKEND_READY% equ 0 (
    curl -s http://localhost:5000/api/health >nul 2>&1
    if not errorlevel 1 (
        echo [OK] 后端服务已启动 (http://localhost:5000)
        set BACKEND_READY=1
    )
)

if %FRONTEND_READY% equ 0 (
    curl -s http://localhost:3000 >nul 2>&1
    if not errorlevel 1 (
        echo [OK] 前端服务已启动 (http://localhost:3000)
        set FRONTEND_READY=1
    )
)

if %BACKEND_READY% equ 1 if %FRONTEND_READY% equ 1 (
    goto :open_browser
)

set /a count+=2
echo 正在等待服务启动... (%count%秒)
goto :check_services

:open_browser
echo.
echo ========================================
echo  服务启动完成！
echo ========================================
echo.
echo 前端地址: http://localhost:3000
echo 后端地址: http://localhost:5000
echo 健康检查: http://localhost:5000/api/health
echo.
echo 正在打开浏览器...
echo.

start http://localhost:3000

echo [完成] 系统已启动！
echo.
echo 提示:
echo - 请不要关闭后端和前端的命令行窗口
echo - 如需停止服务，请在相应窗口按 Ctrl+C
echo.
pause
