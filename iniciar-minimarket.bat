@echo off
cd /d "%~dp0"
title Iniciando MiniMarket...

:: 1. Iniciar MySQL de XAMPP solo si no esta corriendo
tasklist /FI "IMAGENAME eq mysqld.exe" 2>NUL | find /I /N "mysqld.exe">NUL
if "%ERRORLEVEL%"=="1" (
    echo Iniciando MySQL...
    start /min "" "C:\xampp\mysql\bin\mysqld.exe" --defaults-file="C:\xampp\mysql\bin\my.ini" --standalone
    timeout /t 4 /nobreak >nul
)

:: 2. Iniciar Backend (Flask en puerto 5000)
echo Iniciando Backend...
start "MiniMarket - Backend" /min cmd /c "cd /d "%~dp0" && .\venv\Scripts\python.exe .\backend\main.py"

:: 3. Iniciar Frontend (Next.js en puerto 3000)
echo Iniciando Frontend...
start "MiniMarket - Frontend" /min cmd /c "cd /d "%~dp0frontend" && npm run start"

:: 4. Esperar a que levanten los servidores y abrir el navegador
timeout /t 5 /nobreak >nul
start "" "http://localhost:3000"
exit