@echo off
setlocal EnableExtensions

set "PROJECT_DIR=%~dp0"
if "%PROJECT_DIR:~-1%"=="\" set "PROJECT_DIR=%PROJECT_DIR:~0,-1%"
cd /d "%PROJECT_DIR%"

echo ==================================================
echo        Instalacion de MiniMarket (Windows)
echo ==================================================
echo.

where python >nul 2>&1
if errorlevel 1 (
    echo [ERROR] No se encontro Python en el PATH. Instale Python 3.10 o superior y vuelva a intentar.
    pause
    exit /b 1
)

where npm >nul 2>&1
if errorlevel 1 (
    echo [ERROR] No se encontro Node.js / npm en el PATH. Instale Node.js 18 o superior y vuelva a intentar.
    pause
    exit /b 1
)

echo === 1. Configurando Backend (Python) ===
if not exist "%PROJECT_DIR%\venv\Scripts\python.exe" (
    python -m venv venv
    if errorlevel 1 (
        echo [ERROR] No se pudo crear el entorno virtual de Python.
        pause
        exit /b 1
    )
)

"%PROJECT_DIR%\venv\Scripts\python.exe" -m pip install --upgrade pip
if errorlevel 1 (
    echo [ERROR] Error al actualizar pip.
    pause
    exit /b 1
)

"%PROJECT_DIR%\venv\Scripts\python.exe" -m pip install -r "%PROJECT_DIR%\backend\requirements.txt"
if errorlevel 1 (
    echo [ERROR] Error al instalar las dependencias de Python.
    pause
    exit /b 1
)

"%PROJECT_DIR%\venv\Scripts\python.exe" "%PROJECT_DIR%\backend\db\connection.py"
if errorlevel 1 (
    echo [ERROR] No se pudo inicializar o verificar la base de datos.
    pause
    exit /b 1
)

echo.
echo === 2. Configurando Frontend (Next.js) ===
cd /d "%PROJECT_DIR%\frontend"
> ".env.local" echo NEXT_PUBLIC_API_URL=http://localhost:5000

call npm install
if errorlevel 1 (
    echo [ERROR] Error al instalar las dependencias de Node.js.
    pause
    exit /b 1
)

call npm run build
if errorlevel 1 (
    echo [ERROR] Error al compilar el frontend Next.js.
    pause
    exit /b 1
)

echo.
echo === 3. Creando acceso directo en el Escritorio ===
cd /d "%PROJECT_DIR%"
set "MM_VBS=%PROJECT_DIR%\iniciar-minimarket.vbs"
set "MM_ICO=%PROJECT_DIR%\frontend\public\iconfinder-basket-4341280_120547.ico"

powershell -NoProfile -ExecutionPolicy Bypass -Command ^
  "$q = [char]34; $desktop = [Environment]::GetFolderPath('Desktop'); $lnkPath = Join-Path $desktop 'MiniMarket.lnk'; $ws = New-Object -ComObject WScript.Shell; $sc = $ws.CreateShortcut($lnkPath); $sc.TargetPath = Join-Path $env:SystemRoot 'System32\wscript.exe'; $sc.Arguments = $q + $env:MM_VBS + $q; $sc.WorkingDirectory = $env:PROJECT_DIR; $sc.Description = 'Abrir sistema MiniMarket'; if (Test-Path $env:MM_ICO) { $sc.IconLocation = $env:MM_ICO + ',0' }; $sc.Save(); Write-Output ('Acceso directo creado en: ' + $lnkPath)"

if errorlevel 1 (
    echo [ADVERTENCIA] No se pudo crear el acceso directo automaticamente en el Escritorio.
)

echo.
echo ==================================================
echo   Instalacion completada correctamente.
echo   Ya puede abrir MiniMarket desde el Escritorio.
echo ==================================================
pause
exit /b 0
