@echo off
chcp 65001 >nul
setlocal
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo.
  echo 未找到 Node.js。请先安装 Node.js 18 或更新版本：https://nodejs.org/
  echo.
  pause
  exit /b 1
)

if not exist "dist\index.html" (
  echo 正在生成站点文件...
  node scripts\build-site.mjs
  if errorlevel 1 (
    pause
    exit /b 1
  )
)

node server.mjs
if errorlevel 1 pause
