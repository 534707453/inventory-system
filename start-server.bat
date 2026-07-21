@echo off
title Inventory System - Backend

cd /d "%~dp0"

echo ================================================
echo         Inventory System - Backend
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

echo Starting Backend Service...
echo.
npm start
