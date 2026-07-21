
$MYSQL_BIN    = "C:\Program Files\MySQL\MySQL Server 8.4\bin"
$MYSQL_DATADIR = "D:\Negen\mysql-data"
$MYSQL_PORT   = 3307
$BACKEND_DIR  = "D:\Negen\server"
$FRONTEND_DIR = "D:\Negen\client"
$BACKEND_PORT = 3000
$FRONTEND_PORT= 8080
$LOG_DIR      = "D:\Negen\logs"

if (-not (Test-Path $LOG_DIR)) {
    New-Item -ItemType Directory -Path $LOG_DIR -Force | Out-Null
}

function Write-Step($msg) { Write-Host "[INFO] $msg" -ForegroundColor Cyan }
function Write-Ok($msg)   { Write-Host "[OK]   $msg" -ForegroundColor Green }
function Write-Err($msg)  { Write-Host "[ERR]  $msg" -ForegroundColor Red }
function Write-Warn($msg) { Write-Host "[WARN] $msg" -ForegroundColor Yellow }

function GetStatus {
    $status = @{}
    # MySQL - check by port to distinguish from other MySQL instances
    $status['MySQL'] = (Get-NetTCPConnection -LocalPort $MYSQL_PORT -State Listen -ErrorAction SilentlyContinue) -ne $null
    $status['Backend']  = (Get-NetTCPConnection -LocalPort $BACKEND_PORT -State Listen -ErrorAction SilentlyContinue) -ne $null
    $status['Frontend'] = (Get-NetTCPConnection -LocalPort $FRONTEND_PORT -State Listen -ErrorAction SilentlyContinue) -ne $null
    return $status
}

function ShowStatus {
    Write-Host ""
    Write-Host "============== Service Status ==============" -ForegroundColor Yellow
    $s = GetStatus
    foreach ($name in @('MySQL','Backend','Frontend')) {
        if ($s[$name]) { Write-Host "  $name : Running" -ForegroundColor Green }
        else           { Write-Host "  $name : Stopped" -ForegroundColor Red }
    }
    Write-Host "============================================" -ForegroundColor Yellow
    Write-Host ""
}

function StartMySQL {
    if (Get-NetTCPConnection -LocalPort $MYSQL_PORT -State Listen -ErrorAction SilentlyContinue) {
        Write-Ok "MySQL already running (port $MYSQL_PORT)"
        return
    }
    Write-Step "Starting MySQL (port $MYSQL_PORT)..."
    $outLog = "$LOG_DIR\mysql.out.log"
    $errLog = "$LOG_DIR\mysql.err.log"
    Start-Process -FilePath "$MYSQL_BIN\mysqld.exe" -ArgumentList "--datadir=`"$MYSQL_DATADIR`" --port=$MYSQL_PORT" `
        -RedirectStandardOutput $outLog -RedirectStandardError $errLog -WindowStyle Hidden
    for ($i = 0; $i -lt 15; $i++) {
        Start-Sleep -Seconds 1
        if (Get-NetTCPConnection -LocalPort $MYSQL_PORT -State Listen -ErrorAction SilentlyContinue) {
            Write-Ok "MySQL started ($($i+1)s)"
            return
        }
    }
    Write-Err "MySQL failed to start. Check $errLog"
}

function StopMySQL {
    if (-not (Get-NetTCPConnection -LocalPort $MYSQL_PORT -State Listen -ErrorAction SilentlyContinue)) {
        Write-Ok "MySQL not running"
        return
    }
    Write-Step "Stopping MySQL..."
    & "$MYSQL_BIN\mysqladmin.exe" -u root -P $MYSQL_PORT shutdown 2>$null | Out-Null
    for ($i = 0; $i -lt 10; $i++) {
        Start-Sleep -Seconds 1
        if (-not (Get-NetTCPConnection -LocalPort $MYSQL_PORT -State Listen -ErrorAction SilentlyContinue)) {
            Write-Ok "MySQL stopped"
            return
        }
    }
    # Force kill if still running
    $conn = Get-NetTCPConnection -LocalPort $MYSQL_PORT -State Listen -ErrorAction SilentlyContinue
    if ($conn) {
        $procId = $conn.OwningProcess
        Stop-Process -Id $procId -Force -ErrorAction SilentlyContinue
        Write-Ok "MySQL stopped (forced)"
    }
}

function StartBackend {
    if (Get-NetTCPConnection -LocalPort $BACKEND_PORT -State Listen -ErrorAction SilentlyContinue) {
        Write-Ok "Backend already running (port $BACKEND_PORT)"
        return
    }
    Write-Step "Starting Backend..."
    $outLog = "$LOG_DIR\backend.out.log"
    $errLog = "$LOG_DIR\backend.err.log"
    Start-Process -FilePath "node" -ArgumentList "index.js" -WorkingDirectory $BACKEND_DIR `
        -RedirectStandardOutput $outLog -RedirectStandardError $errLog -WindowStyle Hidden
    for ($i = 0; $i -lt 30; $i++) {
        Start-Sleep -Seconds 1
        if (Get-NetTCPConnection -LocalPort $BACKEND_PORT -State Listen -ErrorAction SilentlyContinue) {
            Write-Ok "Backend started ($($i+1)s)"
            return
        }
    }
    Write-Err "Backend failed to start. Check $errLog"
}

function StopBackend {
    $conn = Get-NetTCPConnection -LocalPort $BACKEND_PORT -State Listen -ErrorAction SilentlyContinue
    if (-not $conn) {
        Write-Ok "Backend not running"
        return
    }
    Write-Step "Stopping Backend..."
    $procId = $conn.OwningProcess
    Stop-Process -Id $procId -Force -ErrorAction SilentlyContinue
    Start-Sleep -Seconds 1
    if (-not (Get-NetTCPConnection -LocalPort $BACKEND_PORT -State Listen -ErrorAction SilentlyContinue)) {
        Write-Ok "Backend stopped"
    } else {
        Write-Warn "Backend may still be stopping..."
    }
}

function StartFrontend {
    if (Get-NetTCPConnection -LocalPort $FRONTEND_PORT -State Listen -ErrorAction SilentlyContinue) {
        Write-Ok "Frontend already running (port $FRONTEND_PORT)"
        return
    }
    Write-Step "Starting Frontend..."
    $outLog = "$LOG_DIR\frontend.out.log"
    $errLog = "$LOG_DIR\frontend.err.log"
    Start-Process -FilePath "node" -ArgumentList "node_modules/vite/bin/vite.js" -WorkingDirectory $FRONTEND_DIR `
        -RedirectStandardOutput $outLog -RedirectStandardError $errLog -WindowStyle Hidden
    for ($i = 0; $i -lt 30; $i++) {
        Start-Sleep -Seconds 1
        if (Get-NetTCPConnection -LocalPort $FRONTEND_PORT -State Listen -ErrorAction SilentlyContinue) {
            Write-Ok "Frontend started ($($i+1)s)"
            return
        }
    }
    Write-Err "Frontend failed to start. Check $errLog"
}

function StopFrontend {
    $conn = Get-NetTCPConnection -LocalPort $FRONTEND_PORT -State Listen -ErrorAction SilentlyContinue
    if (-not $conn) {
        Write-Ok "Frontend not running"
        return
    }
    Write-Step "Stopping Frontend..."
    $procId = $conn.OwningProcess
    Stop-Process -Id $procId -Force -ErrorAction SilentlyContinue
    Start-Sleep -Seconds 1
    if (-not (Get-NetTCPConnection -LocalPort $FRONTEND_PORT -State Listen -ErrorAction SilentlyContinue)) {
        Write-Ok "Frontend stopped"
    } else {
        Write-Warn "Frontend may still be stopping..."
    }
}

function StartAll {
    Write-Host ""
    Write-Host "========== Starting All Services ==========" -ForegroundColor Yellow
    StartMySQL
    StartBackend
    StartFrontend
    Write-Host ""
    Write-Host "========== Start Complete ==========" -ForegroundColor Green
    Write-Host "  Frontend:  http://localhost:$FRONTEND_PORT/" -ForegroundColor White
    Write-Host "  Backend:   http://localhost:$BACKEND_PORT" -ForegroundColor White
    Write-Host "  User: admin  Pass: admin123" -ForegroundColor White
    Write-Host "  Logs:      $LOG_DIR\" -ForegroundColor Gray
    Write-Host "========================================" -ForegroundColor Green
}

function StopAll {
    Write-Host ""
    Write-Step "Stopping all services..."
    StopFrontend
    StopBackend
    StopMySQL
    Write-Host ""
    Write-Ok "All services stopped"
}

function RunTests {
    Write-Host ""
    Write-Step "Running automated tests..."
    Write-Host ""
    node "D:\Negen\test-api.js"
    Write-Host ""
    Write-Host "Press any key to continue..."
    $null = $Host.UI.RawUI.ReadKey('NoEcho,IncludeKeyDown')
}

function CleanData {
    Write-Host ""
    Write-Host "========== Clean Database Data ==========" -ForegroundColor Yellow
    Write-Host "  This will delete all business data (orders, stock, etc.)" -ForegroundColor Red
    Write-Host "  but keep base data (units, categories, admin user, warehouses)" -ForegroundColor Yellow
    Write-Host ""
    $confirm = Read-Host "Are you sure? (y/N)"
    if ($confirm -ne 'y' -and $confirm -ne 'Y') {
        Write-Ok "Cancelled"
        return
    }
    $mysqlExe = "$MYSQL_BIN\mysql.exe"
    & $mysqlExe -u root -P $MYSQL_PORT -e @"
USE inventory;
SET FOREIGN_KEY_CHECKS = 0;
TRUNCATE TABLE inventory_in;
TRUNCATE TABLE inventory_out;
TRUNCATE TABLE inventory_transfer;
TRUNCATE TABLE stock_check_detail;
TRUNCATE TABLE stock_check;
TRUNCATE TABLE stock;
TRUNCATE TABLE purchase_orders;
TRUNCATE TABLE sales_orders;
DELETE FROM products WHERE code LIKE 'AUTO-%';
DELETE FROM suppliers WHERE name LIKE '%测试%';
DELETE FROM customers WHERE name LIKE '%测试%';
DELETE FROM categories WHERE name LIKE '%测试%';
ALTER TABLE products AUTO_INCREMENT = 1;
SET FOREIGN_KEY_CHECKS = 1;
"@
    if ($LASTEXITCODE -eq 0) {
        Write-Ok "Database cleaned"
    } else {
        Write-Err "Failed to clean database. Is MySQL running?"
    }
}

function ShowMenu {
    Clear-Host
    Write-Host "========================================" -ForegroundColor Yellow
    Write-Host "   Inventory System Manager" -ForegroundColor Yellow
    Write-Host "========================================" -ForegroundColor Yellow
    ShowStatus
    Write-Host "  1. Start all services"
    Write-Host "  2. Stop all services"
    Write-Host "  3. Restart all services"
    Write-Host "  4. View backend log (tail 50)"
    Write-Host "  5. View frontend log (tail 50)"
    Write-Host "  6. Run automated tests"
    Write-Host "  7. Clean database (keep base data)"
    Write-Host "  0. Exit"
    Write-Host "========================================" -ForegroundColor Yellow
    Write-Host ""
}

# CLI mode
if ($args.Count -gt 0) {
    switch ($args[0]) {
        'start'   { StartAll }
        'stop'    { StopAll }
        'status'  { ShowStatus }
        'restart' { StopAll; Start-Sleep -Seconds 3; StartAll }
        'test'    { RunTests }
        'clean'   { CleanData }
        default   { Write-Host "Usage: manage.ps1 [start|stop|restart|status|test|clean]" }
    }
    exit
}

# Interactive menu
while ($true) {
    ShowMenu
    $choice = Read-Host "Select an option"
    switch ($choice) {
        '1' { StartAll; Write-Host ""; Write-Host "Press any key to continue..."; $null = $Host.UI.RawUI.ReadKey('NoEcho,IncludeKeyDown') }
        '2' { StopAll; Write-Host ""; Write-Host "Press any key to continue..."; $null = $Host.UI.RawUI.ReadKey('NoEcho,IncludeKeyDown') }
        '3' { StopAll; Start-Sleep -Seconds 3; StartAll; Write-Host ""; Write-Host "Press any key to continue..."; $null = $Host.UI.RawUI.ReadKey('NoEcho,IncludeKeyDown') }
        '4' { if (Test-Path "$LOG_DIR\backend.out.log") { Get-Content "$LOG_DIR\backend.out.log" -Tail 50 | Write-Host } else { Write-Warn "No backend log yet" }; Write-Host ""; Write-Host "Press any key to continue..."; $null = $Host.UI.RawUI.ReadKey('NoEcho,IncludeKeyDown') }
        '5' { if (Test-Path "$LOG_DIR\frontend.out.log") { Get-Content "$LOG_DIR\frontend.out.log" -Tail 50 | Write-Host } else { Write-Warn "No frontend log yet" }; Write-Host ""; Write-Host "Press any key to continue..."; $null = $Host.UI.RawUI.ReadKey('NoEcho,IncludeKeyDown') }
        '6' { RunTests }
        '7' { CleanData; Write-Host ""; Write-Host "Press any key to continue..."; $null = $Host.UI.RawUI.ReadKey('NoEcho,IncludeKeyDown') }
        '0' { Write-Host "Bye!"; exit }
        default { Write-Warn "Invalid option, try again"; Start-Sleep -Seconds 1 }
    }
}
