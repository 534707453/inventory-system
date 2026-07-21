@echo off
title Inventory System - Stopper

echo ================================================
echo         Inventory System - One-Click Stop
echo ================================================
echo.

echo [1/2] Stopping Backend (Port 3000)...
for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":3000" ^| findstr "LISTENING"') do (
    taskkill /F /PID %%a >nul 2>&1
    echo       Killed PID %%a on Port 3000
)
echo       Backend stopped.
echo.

echo [2/2] Stopping Frontend (Port 8080)...
for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":8080" ^| findstr "LISTENING"') do (
    taskkill /F /PID %%a >nul 2>&1
    echo       Killed PID %%a on Port 8080
)
echo       Frontend stopped.
echo.

echo ================================================
echo         All Services Stopped!
echo ================================================
echo.
echo   Press any key to close this window...
pause
