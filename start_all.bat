@echo off
chcp 65001 >nul
echo ========================================
echo  财务单据流程挖掘系统 - 一键启动
echo ========================================
echo.

set SCRIPT_DIR=%~dp0
set BACKEND_DIR=%SCRIPT_DIR%backend
set FRONTEND_DIR=%SCRIPT_DIR%frontend

echo [1/3] 检查环境...
echo.

echo 检查Python环境...
python --version >nul 2>&1
if errorlevel 1 (
    echo [错误] 未找到Python！
    echo 请先安装Python 3.9或更高版本
    echo 下载地址: https://www.python.org/downloads/
    echo.
    pause
    exit /b 1
)
echo Python环境检查通过。
echo.

echo 检查Node.js环境...
node --version >nul 2>&1
if errorlevel 1 (
    echo [错误] 未找到Node.js！
    echo 请先安装Node.js 18或更高版本
    echo 下载地址: https://nodejs.org/
    echo.
    pause
    exit /b 1
)
echo Node.js环境检查通过。
echo.

echo [2/3] 启动后端服务...
echo.
cd /d "%BACKEND_DIR%"
echo 后端服务地址: http://localhost:5000
start "后端服务" cmd /k "python app.py"
echo 后端服务已启动。
echo.

echo [3/3] 启动前端服务...
echo.
cd /d "%FRONTEND_DIR%"
echo 前端服务地址: http://localhost:3000
start "前端服务" cmd /k "npm run dev"
echo 前端服务已启动。
echo.

echo ========================================
echo  启动完成！
echo ========================================
echo.
echo 访问地址：
echo   前端界面: http://localhost:3000
echo   后端API: http://localhost:5000
echo.
echo 注意：
echo   - 已打开两个新的命令窗口分别运行后端和前端服务
echo   - 请等待几秒让服务完全启动后再访问
echo   - 关闭服务请在对应窗口按 Ctrl+C
echo.
echo 正在打开浏览器访问前端界面...
start http://localhost:3000
echo.
pause
