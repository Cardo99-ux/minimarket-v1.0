@echo off
cd /d "%~dp0"
echo === 1. Configurando Backend (Python) ===
python -m venv venv
.\venv\Scripts\python.exe -m pip install --upgrade pip
.\venv\Scripts\python.exe -m pip install -r .\backend\requirements.txt

echo.
echo === 2. Configurando Frontend (Next.js) ===
cd frontend
echo NEXT_PUBLIC_API_URL=http://localhost:5000> .env.local
call npm install
call npm run build

echo.
echo === Instalacion completada ===
pause