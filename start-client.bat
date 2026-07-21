@echo off
title Inventory System - Frontend

cd /d "%~dp0"client

echo ================================================
echo         Inventory System - Frontend
echo ================================================
echo.

echo Checking Node.js...
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ERROR: Node.js not found!
    echo        Download: https://nodejs.org/
    pause
    exit /b 1
)

echo Starting Frontend Service...
echo.
npm run dev
