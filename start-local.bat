@echo off
title GoldCraft Minecraft Shop - Local Preview
color 0B
cd /d "%~dp0"

where node >nul 2>&1
if errorlevel 1 (
    color 0C
    echo [ERROR] Node.js is not installed! Download it from https://nodejs.org
    pause
    exit /b 1
)

echo Starting GoldCraft Minecraft Gold Shop on http://localhost:3000 ...
echo (Press Ctrl+C in this window to stop the server.)
echo.
start "" http://localhost:3000
node server.js
pause
