@echo off
title Inventory System - Launcher

cd /d "%~dp0"

echo ================================================
echo         Inventory System - One-Click Start
echo ================================================
echo.

echo [1/3] Checking Node.js...
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ERROR: Node.js not found!
    echo        Download: https://nodejs.org/
    pause
    exit /b 1
)
echo       Node.js Version:
node --version
echo.

echo [2/3] Starting Backend (Port 3000)...
start "Backend" cmd /k "cd /d ""%~dp0"" && npm start"
echo       Backend started, waiting 3 seconds...
timeout /t 3 /nobreak >nul

echo [3/3] Starting Frontend (Port 5173)...
start "Frontend" cmd /k "cd /d ""%~dp0""client && npm run dev"
echo.

echo ================================================
echo         Startup Complete!
echo ================================================
echo.
echo   Backend API: http://localhost:3000
echo   Frontend:    http://localhost:5173
echo.
echo   Username: admin
echo   Password: admin123
echo.
echo   Press any key to close this window...
pause
