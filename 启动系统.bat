@echo off
chcp 65001 >nul 2>&1
cd /d "%~dp0"
cls
title Inventory System Manager
powershell -ExecutionPolicy Bypass -NoProfile -File "%~dp0manage.ps1"
pause
