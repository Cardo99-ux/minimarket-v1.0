@echo off
title Cerrando MiniMarket...

echo Cerrando Backend y Frontend...
taskkill /FI "WINDOWTITLE eq MiniMarket - Backend*" /T /F >nul 2>&1
taskkill /FI "WINDOWTITLE eq MiniMarket - Frontend*" /T /F >nul 2>&1

echo Cerrando MySQL de forma segura...
"C:\xampp\mysql\bin\mysqladmin.exe" -u root shutdown >nul 2>&1

echo.
echo MiniMarket cerrado correctamente.
timeout /t 2 /nobreak >nul
exit