# MiniMarket

Sistema de minimarket compuesto por una API desarrollada con Flask y una interfaz web desarrollada con Next.js.

## Requisitos

- Windows 10/11
- Python 3.10 o superior
- Node.js 18 o superior y npm
- No requiere un servidor externo de base de datos

## Estructura

- `backend/`: API de Flask
- `frontend/`: interfaz web de Next.js
- `database/minimarket.sqlite3`: base SQLite creada automaticamente
- `docs/`: documentación e imágenes del proyecto
- `backend/requirements.txt`: dependencias de Python
- `instalar.bat`: instalador automático (entorno, build y acceso directo en el Escritorio)
- `iniciar-minimarket.vbs` / `iniciar-minimarket.bat`: lanzador silencioso en Modo App

## Instalación y uso rápido (Modo App)

Para instalar todo en la computadora del usuario final, ejecute **una sola vez** `instalar.bat` (doble clic desde el Explorador, `.\instalar.bat` en PowerShell o `cmd //c instalar.bat` en Git Bash). El script instala dependencias, compila el frontend y crea el acceso directo **MiniMarket** en el Escritorio.

Para usar el sistema a diario, haga doble clic en el ícono **MiniMarket** del Escritorio: los servicios arrancan en segundo plano sin consolas y la aplicación se abre en Modo App (Edge o Chrome). Al cerrar la ventana o apagar la PC, los datos quedan guardados en disco automáticamente.

---

## 1. Base de datos SQLite

Al iniciar el backend por primera vez, se crea automaticamente `database\minimarket.sqlite3` con el esquema y los datos iniciales del sistema.

## 2. Configurar y ejecutar el backend

Desde la raíz del proyecto:

```powershell
python -m venv venv
.\venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
python -m pip install -r .\backend\requirements.txt
```

Si Windows bloquea la activación del entorno virtual, permita temporalmente scripts locales:

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
.\venv\Scripts\Activate.ps1
```

La ruta de la base puede configurarse con `DB_PATH`. El valor predeterminado es `database\minimarket.sqlite3`:

```powershell
$env:DB_PATH = "C:\Datos\minimarket.sqlite3"
$env:FLASK_DEBUG = "1"
```

Puede comprobar la conexión con:

```powershell
python .\backend\db\connection.py
```

Luego inicie la API:

```powershell
python .\backend\main.py
```

La API quedará disponible en `http://localhost:5000`. Puede comprobarla en `http://localhost:5000/`.

## 3. Configurar y ejecutar el frontend

Abra otra terminal PowerShell, vaya a la carpeta del frontend e instale las dependencias:

```powershell
cd .\frontend
npm install
```

Si el backend se ejecuta en `http://localhost:5000`, configure la URL de API en la misma terminal:

```powershell
$env:NEXT_PUBLIC_API_URL = "http://localhost:5000"
```

Inicie el servidor de desarrollo:

```powershell
npm run dev
```

Abra `http://localhost:3000` en el navegador.

Mantenga abiertas ambas terminales: una con Flask en el puerto `5000` y otra con Next.js en el puerto `3000`.

## Variables opcionales

Backend:

| Variable          | Uso                          | Predeterminado          |
| ----------------- | ---------------------------- | ----------------------- |
| `PORT`            | Puerto del servidor Flask    | `5000`                  |
| `FLASK_DEBUG`     | Activa el modo debug con `1` | `0`                     |
| `FRONTEND_ORIGIN` | Origen permitido por CORS    | `http://localhost:3000` |

Frontend:

| Variable              | Uso                | Predeterminado |
| --------------------- | ------------------ | -------------- |
| `NEXT_PUBLIC_API_URL` | URL base de la API | cadena vacía   |

## Ejecución en producción local

Para construir y ejecutar el frontend compilado:

```powershell
cd .\frontend
npm run build
npm run start
```

El backend puede iniciarse con el mismo comando usado en desarrollo:

```powershell
python .\backend\main.py
```
