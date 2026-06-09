---
name: "start-process-mining"
description: "一键启动财务单据流程挖掘系统的后端和前端服务。Invoke when user wants to start the application, launch the process mining system, or when services need to be restarted."
---

# 财务单据流程挖掘系统 - 一键启动

## 功能描述
此 skill 用于一键启动财务单据流程挖掘系统的后端和前端服务。

## 启动流程

### 1. 检查环境
- 确认 Python 3.9+ 已安装
- 确认 Node.js 18+ 已安装

### 2. 启动后端服务
- 进入 `backend` 目录
- 执行 `python app.py`
- 后端服务运行在 `http://localhost:5000`

### 3. 启动前端服务
- 进入 `frontend` 目录
- 执行 `npm run dev`
- 前端服务运行在 `http://localhost:3000`

### 4. 打开浏览器
- 自动打开浏览器访问 `http://localhost:3000`

## 项目结构
```
Process-Mining3.0/
├── backend/
│   ├── app.py          # Flask 应用入口
│   ├── requirements.txt # Python 依赖
│   └── ...
├── frontend/
│   ├── package.json    # Node.js 依赖
│   ├── src/            # React 源代码
│   └── ...
├── start_all.bat       # 一键启动脚本
└── ...
```

## 启动命令

### 方式一：使用批处理脚本（推荐）
双击运行 `start_all.bat` 文件，该文件位于项目根目录。

### 方式二：手动启动
1. 启动后端：
   ```bash
   cd backend
   python app.py
   ```

2. 启动前端（新终端窗口）：
   ```bash
   cd frontend
   npm run dev
   ```

## 访问地址
- **前端界面**: http://localhost:3000
- **后端 API**: http://localhost:5000

## 注意事项
1. 首次启动前，请确保已安装依赖：
   - 后端依赖：`cd backend && pip install -r requirements.txt`
   - 前端依赖：`cd frontend && npm install`

2. 服务启动后，请等待几秒让服务完全初始化后再访问。

3. 停止服务请在对应终端窗口按 `Ctrl+C`。

4. 如果遇到连接错误，请检查：
   - 后端服务是否正常运行在端口 5000
   - 前端服务是否正常运行在端口 3000
   - 防火墙是否阻止了这些端口
