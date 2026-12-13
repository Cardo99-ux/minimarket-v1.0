@echo off
setlocal EnableExtensions

set "PROJECT_DIR=%~dp0"
if "%PROJECT_DIR:~-1%"=="\" set "PROJECT_DIR=%PROJECT_DIR:~0,-1%"
set "FRONTEND_DIR=%PROJECT_DIR%\frontend"
set "LOGS_DIR=%PROJECT_DIR%\logs"
set "PYTHON_EXE=%PROJECT_DIR%\venv\Scripts\python.exe"
set "NEXT_BIN=%FRONTEND_DIR%\node_modules\next\dist\bin\next"
set "XAMPP_MYSQLD=C:\xampp\mysql\bin\mysqld.exe"
set "XAMPP_MYINI=C:\xampp\mysql\bin\my.ini"

if not exist "%LOGS_DIR%" mkdir "%LOGS_DIR%" >nul 2>&1

:: 1. Iniciar MySQL de XAMPP (solo si esta instalado y no esta corriendo)
if exist "%XAMPP_MYSQLD%" (
    tasklist /FI "IMAGENAME eq mysqld.exe" 2>nul | find /I "mysqld.exe" >nul
    if errorlevel 1 (
        powershell -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -Command ^
          "$q = [char]34; Start-Process -FilePath $env:XAMPP_MYSQLD -ArgumentList ('--defaults-file=' + $q + $env:XAMPP_MYINI + $q),'--standalone' -WorkingDirectory 'C:\xampp\mysql\bin' -WindowStyle Hidden"
    )
)

:: 2. Iniciar Backend Flask (puerto 5000) en segundo plano sin ventana si no responde
curl.exe -fsS --max-time 1 "http://127.0.0.1:5000/api/health" >nul 2>&1
if errorlevel 1 (
    if exist "%PYTHON_EXE%" (
        powershell -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -Command ^
          "Start-Process -FilePath $env:PYTHON_EXE -ArgumentList 'backend\main.py' -WorkingDirectory $env:PROJECT_DIR -WindowStyle Hidden -RedirectStandardOutput (Join-Path $env:LOGS_DIR 'backend.log') -RedirectStandardError (Join-Path $env:LOGS_DIR 'backend-error.log')"
    )
)

:: 3. Iniciar Frontend Next.js (npm run start en puerto 3000) sin ventana si no responde
curl.exe -fsS --max-time 1 "http://127.0.0.1:3000/" >nul 2>&1
if errorlevel 1 (
    if exist "%NEXT_BIN%" (
        powershell -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -Command ^
          "$node = (Get-Command node.exe -ErrorAction Stop).Source; Start-Process -FilePath $node -ArgumentList 'node_modules\next\dist\bin\next','start','-p','3000' -WorkingDirectory $env:FRONTEND_DIR -WindowStyle Hidden -RedirectStandardOutput (Join-Path $env:LOGS_DIR 'frontend.log') -RedirectStandardError (Join-Path $env:LOGS_DIR 'frontend-error.log')"
    ) else (
        powershell -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -Command ^
          "Start-Process -FilePath 'cmd.exe' -ArgumentList '/c','npm run start' -WorkingDirectory $env:FRONTEND_DIR -WindowStyle Hidden -RedirectStandardOutput (Join-Path $env:LOGS_DIR 'frontend.log') -RedirectStandardError (Join-Path $env:LOGS_DIR 'frontend-error.log')"
    )
)

:: 4. Esperar con healthcheck real hasta que Backend y Frontend respondan (max 60s)
powershell -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -Command ^
  "$deadline = (Get-Date).AddSeconds(60); $beOk = $false; $feOk = $false; while ((Get-Date) -lt $deadline) { if (-not $beOk) { try { $r = Invoke-WebRequest -Uri 'http://127.0.0.1:5000/api/health' -UseBasicParsing -TimeoutSec 2; if ($r.StatusCode -eq 200) { $beOk = $true } } catch {} }; if (-not $feOk) { try { $r = Invoke-WebRequest -Uri 'http://127.0.0.1:3000/' -UseBasicParsing -TimeoutSec 2; if ($r.StatusCode -eq 200) { $feOk = $true } } catch {} }; if ($beOk -and $feOk) { exit 0 }; Start-Sleep -Milliseconds 500 }; exit 1"

if errorlevel 1 (
    powershell -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -Command ^
      "$ws = New-Object -ComObject WScript.Shell; $ws.Popup('No se pudo iniciar MiniMarket a tiempo. Verifica que se haya ejecutado instalar.bat y revisa la carpeta logs.', 0, 'MiniMarket', 48) | Out-Null"
    exit /b 1
)

:: 5. Abrir sistema en Modo App (Microsoft Edge con fallback a Google Chrome)
set "APP_URL=http://localhost:3000"
set "BROWSER="

if exist "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" (
    set "BROWSER=%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe"
) else if exist "%ProgramFiles%\Microsoft\Edge\Application\msedge.exe" (
    set "BROWSER=%ProgramFiles%\Microsoft\Edge\Application\msedge.exe"
) else (
    for /f "delims=" %%I in ('where msedge.exe 2^>nul') do if not defined BROWSER set "BROWSER=%%I"
)

if not defined BROWSER (
    if exist "%ProgramFiles%\Google\Chrome\Application\chrome.exe" (
        set "BROWSER=%ProgramFiles%\Google\Chrome\Application\chrome.exe"
    ) else if exist "%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe" (
        set "BROWSER=%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe"
    ) else if exist "%LocalAppData%\Google\Chrome\Application\chrome.exe" (
        set "BROWSER=%LocalAppData%\Google\Chrome\Application\chrome.exe"
    ) else (
        for /f "delims=" %%I in ('where chrome.exe 2^>nul') do if not defined BROWSER set "BROWSER=%%I"
    )
)

if defined BROWSER (
    start "" "%BROWSER%" --app=%APP_URL%
) else (
    start "" "%APP_URL%"
)

exit /b 0
