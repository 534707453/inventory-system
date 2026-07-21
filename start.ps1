param(
    [switch]$Help
)

if ($Help) {
    Write-Host "Inventory System - Single Window Launcher"
    Write-Host ""
    Write-Host "Usage:"
    Write-Host "  .\start.ps1    Start backend and frontend services"
    Write-Host ""
    Write-Host "Hotkeys:"
    Write-Host "  Q / Ctrl+C    Stop all services and exit"
    Write-Host "  1             Show backend log only"
    Write-Host "  2             Show frontend log only"
    Write-Host "  0             Show mixed log (default)"
    Write-Host ""
    exit
}

$ErrorActionPreference = "Continue"

$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $ScriptDir

Write-Host ""
Write-Host "================================================" -ForegroundColor Cyan
Write-Host "     Inventory System - Single Window Launcher" -ForegroundColor Cyan
Write-Host "================================================" -ForegroundColor Cyan
Write-Host ""

Write-Host "[Check] Node.js environment..." -ForegroundColor Yellow
try {
    $nodeVersion = node --version
    Write-Host "       Node.js $nodeVersion" -ForegroundColor Green
} catch {
    Write-Host "       ERROR: Node.js not found!" -ForegroundColor Red
    Write-Host "       Download: https://nodejs.org/" -ForegroundColor Red
    Read-Host "Press Enter to exit"
    exit 1
}
Write-Host ""

Write-Host "[1/2] Starting Backend (Port 3000)..." -ForegroundColor Yellow

$backendLog = New-Object System.Collections.ArrayList
$backendJob = Start-Job -ScriptBlock {
    Set-Location $using:ScriptDir
    npm start 2>&1 | ForEach-Object { $_ }
}

$backendReady = $false
$timeout = 15
$elapsed = 0

while (-not $backendReady -and $elapsed -lt $timeout) {
    Start-Sleep -Seconds 1
    $elapsed = $elapsed + 1
    
    $output = Receive-Job -Job $backendJob
    if ($output) {
        foreach ($line in $output) {
            [void]$backendLog.Add($line)
            if ($line -match "server running" -or $line -match "服务器运行在") {
                $backendReady = $true
            }
        }
    }
}

if ($backendReady) {
    Write-Host "       Backend started successfully" -ForegroundColor Green
} else {
    Write-Host "       WARNING: Backend may not be fully started (timeout)" -ForegroundColor Yellow
}
Write-Host ""

Write-Host "[2/2] Starting Frontend (Port 8080)..." -ForegroundColor Yellow

$frontendLog = New-Object System.Collections.ArrayList
$frontendJob = Start-Job -ScriptBlock {
    Set-Location "$using:ScriptDir\client"
    npm run dev 2>&1 | ForEach-Object { $_ }
}

$frontendReady = $false
$timeout = 20
$elapsed = 0

while (-not $frontendReady -and $elapsed -lt $timeout) {
    Start-Sleep -Seconds 1
    $elapsed = $elapsed + 1
    
    $output = Receive-Job -Job $frontendJob
    if ($output) {
        foreach ($line in $output) {
            [void]$frontendLog.Add($line)
            if ($line -match "ready in" -or $line -match "Local:") {
                $frontendReady = $true
            }
        }
    }
}

if ($frontendReady) {
    Write-Host "       Frontend started successfully" -ForegroundColor Green
} else {
    Write-Host "       WARNING: Frontend may not be fully started (timeout)" -ForegroundColor Yellow
}
Write-Host ""

Write-Host "================================================" -ForegroundColor Green
Write-Host "         Startup Complete!" -ForegroundColor Green
Write-Host "================================================" -ForegroundColor Green
Write-Host ""
Write-Host "  Backend API:  http://localhost:3000" -ForegroundColor White
Write-Host "  Frontend:     http://localhost:8080" -ForegroundColor White
Write-Host ""
Write-Host "  Username: admin" -ForegroundColor White
Write-Host "  Password: admin123" -ForegroundColor White
Write-Host ""
Write-Host "  Press Q to stop all services and exit" -ForegroundColor Yellow
Write-Host "  Press 1=backend log | 2=frontend log | 0=mixed log" -ForegroundColor Yellow
Write-Host ""

$viewMode = 0
$running = $true
$lastBackendCount = $backendLog.Count
$lastFrontendCount = $frontendLog.Count

while ($running) {
    $backendOutput = Receive-Job -Job $backendJob
    if ($backendOutput) {
        foreach ($line in $backendOutput) {
            [void]$backendLog.Add($line)
        }
    }
    
    $frontendOutput = Receive-Job -Job $frontendJob
    if ($frontendOutput) {
        foreach ($line in $frontendOutput) {
            [void]$frontendLog.Add($line)
        }
    }
    
    if ($viewMode -eq 0 -or $viewMode -eq 1) {
        if ($backendLog.Count -gt $lastBackendCount) {
            for ($i = $lastBackendCount; $i -lt $backendLog.Count; $i++) {
                Write-Host "[BACKEND] " -ForegroundColor Cyan -NoNewline
                Write-Host $backendLog[$i]
            }
            $lastBackendCount = $backendLog.Count
        }
    }
    
    if ($viewMode -eq 0 -or $viewMode -eq 2) {
        if ($frontendLog.Count -gt $lastFrontendCount) {
            for ($i = $lastFrontendCount; $i -lt $frontendLog.Count; $i++) {
                Write-Host "[FRONTEND] " -ForegroundColor Magenta -NoNewline
                Write-Host $frontendLog[$i]
            }
            $lastFrontendCount = $frontendLog.Count
        }
    }
    
    try {
        if ([Console]::KeyAvailable) {
            $key = [Console]::ReadKey($true)
            if ($key.Key -eq "Q") {
                $running = $false
                Write-Host ""
                Write-Host "Stopping all services..." -ForegroundColor Yellow
            } elseif ($key.Key -eq "D1") {
                $viewMode = 1
                Write-Host ""
                Write-Host "--- Switched to BACKEND log view ---" -ForegroundColor Cyan
                Write-Host ""
                $lastBackendCount = [Math]::Max(0, $backendLog.Count - 20)
            } elseif ($key.Key -eq "D2") {
                $viewMode = 2
                Write-Host ""
                Write-Host "--- Switched to FRONTEND log view ---" -ForegroundColor Magenta
                Write-Host ""
                $lastFrontendCount = [Math]::Max(0, $frontendLog.Count - 20)
            } elseif ($key.Key -eq "D0") {
                $viewMode = 0
                Write-Host ""
                Write-Host "--- Switched to MIXED log view ---" -ForegroundColor Yellow
                Write-Host ""
                $lastBackendCount = $backendLog.Count
                $lastFrontendCount = $frontendLog.Count
            }
        }
    } catch {
        Start-Sleep -Milliseconds 100
    }
    
    $backendJobState = Get-Job -Id $backendJob.Id -ErrorAction SilentlyContinue
    $frontendJobState = Get-Job -Id $frontendJob.Id -ErrorAction SilentlyContinue
    
    if (-not $backendJobState -or $backendJobState.State -ne "Running") {
        Write-Host ""
        Write-Host "Backend service stopped" -ForegroundColor Red
        $running = $false
    }
    if (-not $frontendJobState -or $frontendJobState.State -ne "Running") {
        Write-Host ""
        Write-Host "Frontend service stopped" -ForegroundColor Red
        $running = $false
    }
    
    Start-Sleep -Milliseconds 200
}

Write-Host ""
Write-Host "[Stop] Stopping backend service..." -ForegroundColor Yellow

$backendPorts = netstat -ano | Select-String ":3000.*LISTENING"
if ($backendPorts) {
    foreach ($line in $backendPorts) {
        $parts = $line -split '\s+'
        $procId = $parts[-1]
        if ($procId -match '^\d+$') {
            Stop-Process -Id $procId -Force -ErrorAction SilentlyContinue
            Write-Host "       Killed PID $procId (Port 3000)" -ForegroundColor Green
        }
    }
} else {
    Write-Host "       Backend already stopped" -ForegroundColor Gray
}

Write-Host "[Stop] Stopping frontend service..." -ForegroundColor Yellow

$frontendPorts = netstat -ano | Select-String ":8080.*LISTENING"
if ($frontendPorts) {
    foreach ($line in $frontendPorts) {
        $parts = $line -split '\s+'
        $procId = $parts[-1]
        if ($procId -match '^\d+$') {
            Stop-Process -Id $procId -Force -ErrorAction SilentlyContinue
            Write-Host "       Killed PID $procId (Port 8080)" -ForegroundColor Green
        }
    }
} else {
    Write-Host "       Frontend already stopped" -ForegroundColor Gray
}

Remove-Job -Job $backendJob -Force -ErrorAction SilentlyContinue
Remove-Job -Job $frontendJob -Force -ErrorAction SilentlyContinue

Write-Host ""
Write-Host "================================================" -ForegroundColor Green
Write-Host "         All Services Stopped" -ForegroundColor Green
Write-Host "================================================" -ForegroundColor Green
Write-Host ""
Start-Sleep -Seconds 2
